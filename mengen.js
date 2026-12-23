// Amounts are { n, unit }, so equal units can later be added up when a recipe is imported.
export const UNITS = { // step: what + and − change, start: first value
  'Stück': { step: 1, start: 1 }, g: { step: 50, start: 100 }, kg: { step: .5, start: 1 }, l: { step: .5, start: 1 }, dl: { step: .5, start: 1 },
  'Bund': { step: .5, start: 1 }, 'Würfel': { step: 1, start: 1 }, 'Packung': { step: 1, start: 1 }, 'Dose': { step: 1, start: 1 }, 'Flasche': { step: 1, start: 1 }, 'Beutel': { step: 1, start: 1 },
}
const SPELLINGS = { stk: 'Stück', x: 'Stück', pack: 'Packung', packungen: 'Packung', dosen: 'Dose', flaschen: 'Flasche' }
const UNITS_BY_SECTION = { gemuese: ['Stück', 'g', 'kg'], brot: ['Stück', 'Packung', 'g'], kuehl: ['g', 'Packung', 'Stück'], fleisch: ['g', 'kg', 'Stück'], vorrat: ['g', 'kg', 'Packung'], getraenke: ['l', 'dl', 'Flasche'], tk: ['Packung', 'g'], haushalt: ['Packung', 'Stück'], eigenes: ['Stück', 'g', 'Packung'] }
const UNITS_BY_ITEM = Object.fromEntries([
  [['l', 'dl', 'Packung'], 'Milch,Hafermilch'], [['dl', 'Packung'], 'Vollrahm,Halbrahm,Saucen-Halbrahm,Sauerrahm,Kaffeerahm'],
  [['Stück', 'Packung'], 'Eier,Blätterteig,Kuchenteig,Pizzateig,Joghurt,Mozzarella,Cervelat,Bratwurst'], [['Würfel', 'Packung'], 'Bouillon,Hefe'],
  [['Bund', 'Stück', 'g'], 'Schnittlauch,Peterli,Basilikum,Radiesli'], [['Flasche', 'dl'], 'Weisswein,Rotwein,Prosecco,Olivenöl,Rapsöl,Essig,Sirup'], [['Dose', 'g'], 'Pelati,Thon,Kichererbsen'],
].flatMap(([units, names]) => names.split(',').map(n => [n, units])))
export const unitsFor = item => { const first = UNITS_BY_ITEM[item.name] || UNITS_BY_SECTION[item.section]; const own = item.amount && !UNITS[item.amount.unit] ? [item.amount.unit] : []; return [...own, ...first, ...Object.keys(UNITS).filter(u => !first.includes(u))] }
export const stepOf = unit => UNITS[unit] || { step: 1, start: 1 }

const showNumber = n => { const whole = Math.floor(n), f = { .25: '¼', .5: '½', .75: '¾' }[n - whole]; return f ? (whole || '') + f : String(+n.toFixed(2)).replace('.', ',') }
export const MANY = { Prise: 'Prisen', Packung: 'Packungen', Dose: 'Dosen', Flasche: 'Flaschen' }
const showOne = a => `${['g', 'kg', 'l', 'dl'].includes(a.unit) ? String(+a.n.toFixed(2)).replace('.', ',') : showNumber(a.n)} ${a.n > 1 && MANY[a.unit] || a.unit}`
// "also" holds further amounts that cannot be added up, such as 1 Packung + 120 g
export const showAmount = a => a ? [a, ...(a.also || [])].map(showOne).join(' + ') : ''

export function readNumber(text) {
  const t = text.trim().replace(',', '.'), f = { '½': .5, '¼': .25, '¾': .75 }[t], m = t.match(/^(\d+)\/(\d+)$/)
  const n = f ?? (m ? m[1] / m[2] : Number(t))
  return n > 0 && Number.isFinite(n) ? n : null
}
// Typed text such as "2 l" or "6" becomes an amount; without a unit the item's usual one is used
export function readAmount(text, item) {
  const m = text.match(/^([\d.,/]+|[½¼¾])\s*(\S*)$/), n = m && readNumber(m[1])
  if (!n) return null
  const typed = m[2].toLowerCase(), usual = unitsFor(item)[0]
  const unit = typed ? SPELLINGS[typed] || Object.keys(UNITS).find(u => u.toLowerCase() === typed) : usual === 'g' && n < 20 ? 'Packung' : usual
  return { n, unit }
}
export function convert(a, unit) {
  const base = { g: ['g', 1], kg: ['g', 1000], dl: ['l', .1], l: ['l', 1] }, from = base[a.unit], to = base[unit]
  return { n: from && to && from[0] === to[0] ? +(a.n * from[1] / to[1]).toFixed(3) : UNITS[unit].start, unit }
}

const SAME = [['g', 'kg'], ['dl', 'l']]
// Adds b to a; keeps them side by side when the units do not match
export function addAmounts(a, b) {
  if (!a || !b) return a || b || null
  const parts = [a, ...(a.also || [])].map(({ n, unit }) => ({ n, unit }))
  for (const x of [b, ...(b.also || [])]) {
    const fit = parts.find(q => q.unit === x.unit || SAME.some(s => s.includes(q.unit) && s.includes(x.unit)))
    if (fit) fit.n = +(fit.n + (fit.unit === x.unit ? x.n : convert(x, fit.unit).n)).toFixed(3)
    else parts.push({ n: x.n, unit: x.unit })
  }
  const [first, ...also] = parts
  return also.length ? { ...first, also } : first
}
