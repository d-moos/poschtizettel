// Turns a Cookidoo recipe into items for the list.
import { CATALOGUE } from './katalog.js'
import { plain } from './suche.js'
import { unitsFor, addAmounts } from './mengen.js'

// ---- Loading. Cookidoo does not let other websites read its pages, so a public page reader fetches them.
const READERS = [
  url => fetch('https://r.jina.ai/' + url, { headers: { 'X-Return-Format': 'html' }, signal: AbortSignal.timeout(15000) }),
  url => fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(25000) }),
]
export function findLink(text = '') {
  for (const raw of text.match(/https:\/\/[^\s"'<>]+/g) || []) {
    try {
      const url = new URL(raw)
      if (/^cookidoo\.[a-z]{2,3}(\.[a-z]{2})?$/.test(url.hostname) && /\/recipes\/recipe\/[\w-]+\/r\d+/.test(url.pathname)) return url.origin + url.pathname
    } catch {}
  }
  return null
}
export async function loadRecipe(url) {
  for (const read of READERS) {
    try {
      const r = await read(url)
      const recipe = r.ok && readRecipe(await r.text())
      if (recipe) return recipe
    } catch {}
  }
  throw new Error('unreachable')
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', frac12: '½', frac14: '¼', frac34: '¾', frac13: '⅓', frac23: '⅔', reg: '®', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ss', eacute: 'é', egrave: 'è' }
const decode = s => String(s).replace(/&(#x?[\da-f]+|\w+);/gi, (all, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITIES[e] ?? all).replace(/\s+/g, ' ').trim()

export function readRecipe(html) {
  for (const [, json] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(json), found = [data, ...(Array.isArray(data) ? data : data['@graph'] || [])].find(d => d['@type'] === 'Recipe' && d.recipeIngredient?.length)
      if (found) {
        const [, n, word] = decode([found.recipeYield].flat()[0] || '').match(/(\d+)\s*(.*)/) || [, 1, 'Rezept']
        return { name: decode(found.name), portions: +n || 1, portionWord: word || 'Portionen', lines: found.recipeIngredient.map(decode) }
      }
    } catch {}
  }
  return null
}

// ---- Reading one ingredient line
const FRACTIONS = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 }
const NUM = '(?:\\d+(?:[.,]\\d+)?\\s*[½¼¾⅓⅔]?|[½¼¾⅓⅔])'
const UNIT_WORDS = { kg: 'kg', g: 'g', l: 'l', dl: 'dl', cl: 'cl', ml: 'ml', TL: 'TL', EL: 'EL', Prise: 'Prise', Prisen: 'Prise', Msp: 'Msp.', 'Msp.': 'Msp.', Bund: 'Bund', Zweig: 'Zweige', Zweige: 'Zweige', 'Würfel': 'Würfel', Zehe: 'Zehen', Zehen: 'Zehen', 'Stück': 'Stück', Packung: 'Packung', Packungen: 'Packung', 'Päckchen': 'Packung', Beutel: 'Beutel', Dose: 'Dose', Dosen: 'Dose', Flasche: 'Flasche', Flaschen: 'Flasche', Scheibe: 'Scheiben', Scheiben: 'Scheiben', Blatt: 'Blätter', 'Blätter': 'Blätter', Stange: 'Stangen', Stangen: 'Stangen', Tropfen: 'Tropfen' }
const LINE = new RegExp(`^(?:(${NUM})(?:\\s*[-–]\\s*(${NUM}))?\\s*)?(?:(?:geh|gestr)\\.\\s*)?(?:(${Object.keys(UNIT_WORDS).map(u => u.replace('.', '\\.')).sort((a, b) => b.length - a.length).join('|')})(?=\\s))?\\s*(.+)$`)
const number = s => { const f = s.match(/[½¼¾⅓⅔]/), whole = parseFloat(s.replace(',', '.')); return (whole || 0) + (f ? FRACTIONS[f[0]] : 0) }

export function readLine(line) {
  const [, from, to, unitWord, rest] = decode(line).match(LINE) || []
  if (!rest) return null
  let unit = unitWord ? UNIT_WORDS[unitWord] : from ? 'Stück' : null, n = from ? number(to || from) : null
  let name = rest.replace(/\([^)]*\)/g, ' ').split(',')[0].replace(/\s+(nach Belieben|zum .*|für .*|z\. ?B\. .*)$/i, '').replace(/\s+/g, ' ').trim()
  const cube = name.match(/^(.*bouillon)würfel$/i)
  if (cube) { name = cube[1]; unit = 'Würfel' }
  if (unit === 'ml') { n /= 100; unit = 'dl' }
  if (unit === 'cl') { n /= 10; unit = 'dl' }
  return { name, amount: n && unit ? { n: +n.toFixed(3), unit } : null }
}

// ---- Finding the grocery that belongs to an ingredient
const WORDS = new Map()
for (const item of CATALOGUE) for (const w of [item.name, ...item.also]) if (!WORDS.has(plain(w))) WORDS.set(plain(w), item)
const stem = w => w.length > 4 ? w.replace(/(en|er|e|n|s)$/, '') : w
const STEMS = new Map([...WORDS].map(([w, item]) => [stem(w), item]))
const lookup = w => WORDS.get(w) || STEMS.get(stem(w))
// Describing words that do not change what you buy
const PLAIN_WORDS = /^(frisch|schwarz|weiss|ganz|gross|klein|mittelgross|mittler|reif|gemahlen|gehackt|kalt|warm|lauwarm|weich|fein|grob|trocken|neutral|unbehandelt|bio)(e|er|es|en|em)?$/

export function toItem(name) {
  const n = plain(name), whole = lookup(n)
  if (whole) return { ...whole }
  const words = n.split(/[\s-]+/).filter(Boolean)
  const kept = words.filter(w => !PLAIN_WORDS.test(w)), core = lookup(kept.join(' '))
  if (core) return { ...core }
  // Otherwise keep the recipe's own name, but borrow icon and section: "Milchschokolade" from Schokolade
  let like = kept.map(lookup).filter(Boolean).pop()
  if (!like) for (const w of [...kept].reverse()) {
    const ends = [...WORDS.keys()].filter(k => k.length > 3 && !k.includes(' ') && (w.endsWith(k) || w.endsWith(stem(k)) && stem(k).length > 3)).sort((a, b) => b.length - a.length)[0]
    if (ends) { like = WORDS.get(ends); break }
  }
  return like ? { name, section: like.section, icon: like.icon || like.name, where: like.where } : { name, section: 'eigenes', where: 'Dafür gibt es noch keinen Hinweis.' }
}

const LITTLE = ['TL', 'EL', 'Prise', 'Msp.', 'Tropfen']
const liquid = item => item.section === 'getraenke' || ['l', 'dl'].includes(unitsFor({ ...item, amount: null })[0])
const scale = (a, f) => a && { ...a, n: +(a.n * f).toPrecision(3) }

// Merges the lines into one entry per grocery. "home" marks what is probably in the kitchen already.
export function toEntries(lines, factor = 1) {
  const entries = new Map(), eggs = { eigelb: 0, eiweiss: 0 }
  for (const line of lines) {
    const read = readLine(line)
    if (!read?.name || plain(read.name) === 'wasser') continue // tap water
    let item = toItem(read.name)
    if (item.name === 'Peperoni' && LITTLE.includes(read.amount?.unit)) item = toItem('Paprikapulver')
    const part = Object.keys(eggs).find(k => plain(read.name).startsWith(k))
    let amount = scale(read.amount, factor)
    if (amount?.unit === 'g' && liquid(item)) amount = amount.n >= 1000 ? { n: +(amount.n / 1000).toPrecision(3), unit: 'l' } : { n: +(amount.n / 100).toPrecision(3), unit: 'dl' }
    const home = !!amount && LITTLE.includes(amount.unit) || plain(read.name) === 'eiswurfel' || ['Salz', 'Pfeffer'].includes(item.name)
    const known = entries.get(item.name) || { item, amount: null, home: true }
    // The same egg gives a yolk and a white
    if (part && amount) { const before = Math.max(eggs.eigelb, eggs.eiweiss); eggs[part] += amount.n; amount = { n: Math.max(eggs.eigelb, eggs.eiweiss) - before, unit: 'Stück' } }
    // A pinch on top of a real amount is not worth listing
    if (home && known.amount && !LITTLE.includes(known.amount.unit)) amount = null
    else if (!home && known.amount && LITTLE.includes(known.amount.unit)) known.amount = null
    if (amount?.n) known.amount = addAmounts(known.amount, amount)
    known.home &&= home
    entries.set(item.name, known)
  }
  for (const e of entries.values()) for (const a of [e.amount, ...(e.amount?.also || [])]) if (a && ['Stück', 'Würfel', 'Packung', 'Dose', 'Flasche'].includes(a.unit)) a.n = Math.ceil(a.n - .01)
  return [...entries.values()]
}
