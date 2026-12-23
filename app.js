import { SECTIONS, CATALOGUE } from './katalog.js'
import { plain, search, splitAmount } from './suche.js'
import { unitsFor, stepOf, showAmount, readNumber, readAmount, convert, addAmounts } from './mengen.js'
import { iconSvg } from './icons.js'
import { findLink, loadRecipe, toEntries } from './rezept.js'
import { photosFor } from './fotos.js'

const $ = s => document.querySelector(s)
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n }
const label = (node, text) => { node.setAttribute('aria-label', text); return node }
function picture(item) {
  const svg = iconSvg(item.icon || item.name)
  if (!svg) return el('div', { className: 'letter', textContent: item.name[0].toUpperCase() })
  const t = document.createElement('template')
  t.innerHTML = svg // our own drawings only
  return t.content.firstChild
}
const inCatalogue = name => CATALOGUE.find(i => i.name === name)

// ---- What is remembered on this device
const KEY = 'poschtizettel', PHOTO_KEY = 'poschtizettel-fotos'
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback } catch { return fallback } }
const EMPTY = { items: [], used: {}, notes: {} }
let state = { ...EMPTY, ...read(KEY) }, photos = read(PHOTO_KEY, {})
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { toast('Speichern nicht möglich: kein Platz auf dem Gerät') } }
addEventListener('storage', e => { if (e.key === KEY) { state = { ...EMPTY, ...read(KEY) }; render() } })
const find = name => state.items.find(i => plain(i.name) === plain(name))
const count = name => state.used[name] = (state.used[name] || 0) + 1

// ---- The list
const iphone = /iPhone|iPad/.test(navigator.userAgent), installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
function render() {
  const { items } = state
  $('#count').textContent = items.length ? `${items.length} Artikel` : 'Poschtizettel'
  const parts = []
  if (!items.length) parts.push(el('p', { className: 'empty', textContent: 'Deine Liste ist leer. Füge unten etwas hinzu oder hole die Zutaten aus einem Cookidoo-Rezept.' }))
  else {
    const route = el('div', { className: 'route' })
    for (const [id, section] of Object.entries(SECTIONS)) {
      const here = items.filter(i => i.section === id)
      if (!here.length) continue
      const s = el('section', {}, el('h2', { textContent: section.name }), el('div', { className: 'tiles' }, ...here.map(tile)))
      s.dataset.section = id
      route.append(s)
    }
    parts.push(route, el('p', { className: 'hint', textContent: 'Antippen: erledigt. Gedrückt halten: Menge, Bilder und Standort.' }))
  }
  if (iphone && !installed) parts.push(el('p', { className: 'hint', textContent: 'Als App installieren: In Safari auf «Teilen» tippen, dann «Zum Home-Bildschirm». Mach das vor der ersten Liste, denn die installierte App hat ihren eigenen Speicher.' }))
  $('#list').replaceChildren(...parts)
}

function tile(item) {
  const size = item.name.length
  const b = el('button', { className: 'tile' }, picture(item), el('b', { textContent: item.name, className: size > 13 ? 'longer' : size > 12 ? 'long' : '' }))
  if (item.amount) b.append(el('span', { textContent: showAmount(item.amount) }))
  let timer, start, held = false
  const cancel = () => clearTimeout(timer)
  b.onpointerdown = e => { held = false; start = e; timer = setTimeout(() => { held = true; openCard(item) }, 450) }
  b.onpointermove = e => { if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 10) cancel() }
  b.onpointerup = b.onpointercancel = b.onpointerleave = cancel
  b.oncontextmenu = e => { e.preventDefault(); cancel(); if (!held) { held = true; openCard(item) } }
  b.onclick = e => { if (held && e.detail) { held = false; return } done(item, b) }
  return b
}

let undo = null, toastTimer
function toast(text, before) {
  undo = before
  $('#toast span').textContent = text
  $('#toast button').hidden = !before
  $('#toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => $('#toast').hidden = true, 5000)
}
$('#toast button').onclick = () => { if (undo) state.items = JSON.parse(undo); undo = null; $('#toast').hidden = true; save(); render() }

function done(item, b) {
  if (!state.items.includes(item)) return
  const before = JSON.stringify(state.items)
  state.items = state.items.filter(i => i !== item)
  save()
  b.classList.add('gone')
  setTimeout(render, 160)
  toast(`${item.name} erledigt`, before)
}

// ---- Amount: − number + and a row of units, the item's usual ones first
function amountEditor(item, changed) {
  const units = unitsFor(item), also = item.amount?.also
  let unit = item.amount?.unit || units[0]
  const field = label(el('input', { inputMode: 'decimal', autocomplete: 'off', placeholder: '–' }), `Menge ${item.name}`)
  const chips = units.map(u => { const b = el('button', { type: 'button', textContent: u }); b.onclick = () => { unit = u; set(item.amount && stepOf(item.amount.unit) ? convert(item.amount, u) : { n: stepOf(u).start, unit: u }) }; return b })
  const text = a => String(+a.n.toFixed(2)).replace('.', ',')
  const show = () => chips.forEach(b => b.setAttribute('aria-pressed', b.textContent === unit))
  const set = (a, typing) => { item.amount = a && also ? { ...a, also } : a; if (!typing) field.value = a ? text(a) : ''; show(); save(); changed() }
  const step = dir => {
    const { step: by, start } = stepOf(unit), n = item.amount ? +(item.amount.n + dir * by).toFixed(3) : dir > 0 ? start : 0
    set(n > 0 ? { n, unit } : null)
  }
  field.oninput = () => { const n = readNumber(field.value); set(n ? { n, unit } : null, true) }
  field.value = item.amount ? text(item.amount) : ''
  show()
  return el('div', { className: 'amount' },
    el('div', { className: 'stepper' }, label(el('button', { type: 'button', textContent: '−', onclick: () => step(-1) }), 'Weniger'), field, label(el('button', { type: 'button', textContent: '+', onclick: () => step(1) }), 'Mehr')),
    el('div', { className: 'units' }, ...chips))
}

// ---- Item card
const SHOPS = {
  coop:   { name: 'Coop',   site: 'coop.ch',   url: q => 'https://www.coop.ch/de/search/?text=' + q },
  migros: { name: 'Migros', site: 'migros.ch', url: q => 'https://www.migros.ch/de/search?query=' + q },
}
function shelf(item, id) {
  const shop = SHOPS[id], body = el('div', {}, el('p', { className: 'none', textContent: 'Bilder werden gesucht …' }))
  photosFor(item, id).then(pics => {
    if (!pics.length) return body.replaceChildren(el('p', { className: 'none', textContent: 'Keine Bilder gefunden.' }))
    const strip = label(el('div', { className: 'strip', tabIndex: 0 }, ...pics.map(p => {
      const img = el('img', { crossOrigin: 'anonymous', loading: 'lazy', alt: '', src: p.img }), figure = el('figure', {}, img, el('figcaption', { textContent: p.name }))
      img.onerror = () => figure.remove()
      return figure
    })), `Bilder von ${item.name} bei ${shop.name}`)
    strip.setAttribute('role', 'group')
    body.replaceChildren(strip)
  }, () => body.replaceChildren(el('p', { className: 'none', textContent: 'Bilder brauchen eine Internetverbindung.' })))
  return el('div', { className: 'shelf' }, el('div', { className: 'shelfhead' }, el('h3', { textContent: `Bei ${shop.name}` }), el('a', { href: shop.url(encodeURIComponent(item.name)), target: '_blank', rel: 'noopener', textContent: `${shop.site} öffnen` })), body)
}

async function shrink(file) {
  const bitmap = await createImageBitmap(file), f = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height))
  const canvas = el('canvas', { width: Math.round(bitmap.width * f), height: Math.round(bitmap.height * f) })
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', .8)
}

function openCard(item) {
  const card = $('#card')
  card.dataset.section = item.section
  const note = label(el('textarea', { value: state.notes[item.name] || '', placeholder: 'z. B. hinten links, unter dem Halbrahm', oninput: e => { state.notes[item.name] = e.target.value; if (!e.target.value) delete state.notes[item.name]; save() } }), 'Meine Notiz')
  const file = el('input', { type: 'file', accept: 'image/*' }), photo = el('label', { className: 'photo' }), problem = el('p', { className: 'none' })
  const showPhoto = () => photo.replaceChildren(...(photos[item.name] ? [el('img', { src: photos[item.name], alt: `Mein Bild von ${item.name}` })] : []), photos[item.name] ? 'Bild ersetzen' : 'Eigenes Bild hinzufügen', file)
  file.onchange = async () => {
    if (!file.files[0]) return
    const old = photos[item.name]
    try {
      photos[item.name] = await shrink(file.files[0])
      localStorage.setItem(PHOTO_KEY, JSON.stringify(photos))
      problem.textContent = ''
    } catch { if (old) photos[item.name] = old; else delete photos[item.name]; problem.textContent = 'Das Bild konnte nicht gespeichert werden.' }
    showPhoto()
  }
  showPhoto()
  const amountText = el('p', { textContent: showAmount(item.amount) })
  const more = [item.from?.length && `Für ${item.from.join(', ')}`].filter(Boolean).map(textContent => el('p', { className: 'more', textContent }))
  card.replaceChildren(
    el('div', { className: 'top' }, picture(item), el('div', {}, el('h2', { id: 'cardname', textContent: item.name }), amountText), el('button', { textContent: 'Schliessen', onclick: () => card.close() })),
    el('div', { className: 'body' }, amountEditor(item, () => { amountText.textContent = showAmount(item.amount); render() }), ...more,
      shelf(item, 'coop'), shelf(item, 'migros'), el('p', { className: 'credit', textContent: 'Fotos: Open Food Facts, CC BY-SA' }),
      el('div', {}, el('h3', { textContent: 'Wo finde ich das?' }), el('p', { textContent: inCatalogue(item.name)?.where || item.where || SECTIONS[item.section].where })),
      el('div', {}, el('h3', { textContent: 'Meine Notiz' }), note), el('div', {}, photo, problem)))
  card.showModal()
  card.scrollTop = 0
}
for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d && e.clientY < d.getBoundingClientRect().top) d.close() }

// ---- Adding
const input = $('#add input'), panel = $('#suggest')
const POPULAR = ['Milch', 'Ruchbrot', 'Eier', 'Butter', 'Bananen', 'Tomaten', 'Joghurt', 'Kaffee', 'Zwiebeln', 'Spaghetti', 'Äpfel', 'Rüebli']
let message = '', latest = null
const own = name => ({ name, section: 'eigenes' })

function add(item, amount) {
  latest = find(item.name)
  if (latest) { message = `${latest.name} ist schon auf der Liste`; if (amount) latest.amount = readAmount(amount, latest) }
  else {
    const { name, section, icon } = item
    latest = { name, section, ...(icon && { icon }), amount: readAmount(amount, item) }
    state.items.push(latest); count(name)
    message = `${name} hinzugefügt. Wie viel?`
  }
  save(); render()
  input.value = ''
  suggest()
}

function options() {
  const { name, amount } = splitAmount(input.value)
  if (!name) {
    const often = Object.keys(state.used).sort((a, b) => state.used[b] - state.used[a])
    return [...new Set([...often, ...POPULAR])].filter(n => !find(n)).slice(0, 10).map(n => ({ item: inCatalogue(n) || own(n), amount: '', via: '' }))
  }
  // Own words used before are suggested too
  const mine = Object.keys(state.used).filter(n => !inCatalogue(n) && plain(n).startsWith(plain(name))).slice(0, 2).map(n => ({ item: own(n), amount, via: '', score: 90 }))
  const hits = [...mine, ...search(name, state.used).map(r => ({ ...r, amount }))].slice(0, 5)
  if (hits[0]?.score !== 100 && !mine.some(h => plain(h.item.name) === plain(name))) hits.push({ item: own(name), amount, own: true })
  return hits
}

function suggest() {
  const list = options(), empty = !input.value.trim()
  panel.hidden = false
  panel.replaceChildren(...(latest ? [el('p', { className: 'added', textContent: message }), amountEditor(latest, render)] : []), el('p', { textContent: empty && Object.keys(state.used).length ? 'Oft gebraucht' : 'Vorschläge' }), el('div', { className: empty ? 'chips' : 'rows' }, ...list.map(o => {
    const b = el('button', { type: 'button' }, picture(o.item), el('b', { textContent: o.own ? `«${o.item.name}» so hinzufügen` : o.item.name }))
    b.dataset.section = o.item.section
    const extra = [o.via, o.amount, find(o.item.name) && 'auf der Liste'].filter(Boolean).join(', ')
    if (extra) b.append(el('span', { textContent: extra }))
    b.onclick = () => { add(o.item, o.amount); input.focus() }
    return b
  })))
}
input.onfocus = () => { $('#toast').hidden = true; suggest() }
input.oninput = () => {
  const link = findLink(input.value)
  if (link) { input.value = ''; input.blur(); return openRecipe(link) }
  latest = null
  suggest()
}
panel.onmousedown = e => { if (e.target.closest('button')) e.preventDefault() } // keep the keyboard open
$('.add').addEventListener('focusout', e => { if (!$('.add').contains(e.relatedTarget)) { panel.hidden = true; latest = null } })
$('.add').onkeydown = e => { if (e.key === 'Escape') document.activeElement.blur() }
$('#add').onsubmit = e => {
  e.preventDefault()
  if (!input.value.trim()) return document.activeElement === input || document.activeElement === document.body ? input.focus() : document.activeElement.blur()
  const [best] = options(), { name, amount } = splitAmount(input.value)
  // Enter takes the best hit only when it is a clear one; otherwise keep what was typed
  add(best.own || best.score >= 45 ? best.item : own(name), amount)
}
// iPhone lays its keyboard over the page: lift the bar above it
const lift = () => { const v = visualViewport, gap = innerHeight - v.height - v.offsetTop; document.documentElement.style.setProperty('--keyboard', gap > 80 && v.scale === 1 ? gap + 'px' : '0px') }
visualViewport?.addEventListener('resize', lift)
visualViewport?.addEventListener('scroll', lift)

// ---- Recipe
const recipe = $('#recipe')
let loading = 0
const sheet = (title, ...kids) => recipe.replaceChildren(el('div', { className: 'sheet' }, el('div', { className: 'sheethead' }, el('h2', { id: 'recipename', textContent: title }), el('button', { textContent: 'Schliessen', onclick: () => recipe.close() })), ...kids))
recipe.onclose = () => loading++

function askForRecipe(problem) {
  const field = label(el('input', { type: 'url', placeholder: 'https://cookidoo.ch/…', autocomplete: 'off' }), 'Link zum Cookidoo-Rezept')
  const take = text => { const link = findLink(text); link ? openRecipe(link) : askForRecipe('Das ist kein Link zu einem Cookidoo-Rezept. Öffne das Rezept in Cookidoo, tippe auf «Teilen» und kopiere den Link.') }
  const lines = label(el('textarea', { placeholder: '100 g Rüebli\n2 Eier' }), 'Zutaten, eine pro Zeile')
  const paste = el('button', { className: 'main', textContent: 'Kopierten Link einfügen', onclick: async () => { let text; try { text = await navigator.clipboard.readText() } catch { return field.focus() } take(text) } })
  sheet('Rezept von Cookidoo',
    ...(problem ? [Object.assign(el('p', { className: 'error', textContent: problem }), { role: 'alert' })] : []),
    ...(navigator.clipboard?.readText ? [paste] : []),
    el('form', { className: 'linkform', onsubmit: e => { e.preventDefault(); take(field.value) } }, field, el('button', { textContent: 'Laden' })),
    el('details', {}, el('summary', { textContent: 'Zutaten als Text einfügen' }), lines, el('button', { className: 'second', textContent: 'Zutaten prüfen', onclick: () => { const l = lines.value.split('\n').filter(x => x.trim()); if (l.length) confirmRecipe({ name: 'Rezept', portions: 1, portionWord: 'Mal', lines: l }) } })))
}

async function openRecipe(link) {
  if (!recipe.open) recipe.showModal()
  if (!link) return askForRecipe()
  const mine = ++loading
  sheet('Rezept wird geladen …', el('p', { textContent: 'Das dauert meist ein paar Sekunden.' }))
  try {
    const r = await loadRecipe(link)
    if (mine === loading) confirmRecipe(r)
  } catch {
    if (mine !== loading) return
    askForRecipe(navigator.onLine ? 'Das Rezept konnte nicht geladen werden. Versuche es nochmals oder füge die Zutaten als Text ein.' : 'Du bist offline. Zum Laden braucht es eine Internetverbindung.')
    recipe.querySelector('.linkform input').value = link
  }
}

function confirmRecipe(r) {
  let portions = r.portions
  const chosen = new Map() // what the user ticked or unticked, kept when the portions change
  const picks = el('div', { className: 'picks' }), button = el('button', { className: 'main' }), number = el('output', {})
  let entries
  const on = e => chosen.get(e.item.name) ?? !e.home
  const total = () => { const n = entries.filter(on).length; button.textContent = n ? `${n} Artikel hinzufügen` : 'Nichts ausgewählt'; button.disabled = !n }
  const row = e => {
    const box = el('input', { type: 'checkbox', checked: on(e), onchange: () => { chosen.set(e.item.name, box.checked); total() } })
    const n = el('label', { className: 'pick' }, box, picture(e.item), el('div', {}, el('b', { textContent: e.item.name }), el('span', { textContent: [showAmount(e.amount), find(e.item.name) && 'schon auf der Liste'].filter(Boolean).join(', ') })))
    n.dataset.section = e.item.section
    return n
  }
  const show = () => {
    entries = toEntries(r.lines, portions / r.portions)
    number.textContent = portions
    const order = Object.keys(SECTIONS), sorted = [...entries].sort((a, b) => order.indexOf(a.item.section) - order.indexOf(b.item.section))
    const need = sorted.filter(e => !e.home), home = sorted.filter(e => e.home)
    picks.replaceChildren(...need.map(row), ...(home.length ? [el('h3', { className: 'homehead', textContent: 'Hast du wohl schon zuhause' }), ...home.map(row)] : []))
    total()
  }
  const change = by => { portions = Math.max(1, portions + by); show() }
  button.onclick = () => {
    const before = JSON.stringify(state.items), picked = entries.filter(on)
    for (const { item: { name, section, icon }, amount } of picked) {
      let item = find(name)
      if (item) item.amount = addAmounts(item.amount, amount)
      else { item = { name, section, ...(icon && { icon }), amount }; state.items.push(item) }
      if (r.name !== 'Rezept') item.from = [...new Set([...(item.from || []), r.name])]
      count(name)
    }
    save(); render(); recipe.close()
    toast(`${picked.length} Artikel hinzugefügt`, before)
  }
  sheet(r.name,
    el('div', { className: 'portions' }, el('div', { className: 'stepper' }, label(el('button', { type: 'button', textContent: '−', onclick: () => change(-1) }), 'Weniger'), number, label(el('button', { type: 'button', textContent: '+', onclick: () => change(1) }), 'Mehr')), el('span', { textContent: r.portionWord })),
    picks, el('div', { className: 'confirm' }, button))
  show()
  recipe.scrollTop = 0
}
$('#recipebutton').onclick = () => openRecipe()

// ---- Start
render()
const shared = new URLSearchParams(location.search)
if (shared.size) {
  history.replaceState(null, '', location.pathname)
  const text = ['url', 'text', 'title'].map(k => shared.get(k) || '').join(' ')
  if (text.trim()) { const link = findLink(text); openRecipe(link); if (!link) askForRecipe('Im geteilten Inhalt war kein Link zu einem Cookidoo-Rezept.') }
}
navigator.storage?.persist?.()
navigator.serviceWorker?.register('sw.js')
