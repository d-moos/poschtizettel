import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CATALOGUE } from '../katalog.js'
import { ICONS } from '../icons.js'
import { search, splitAmount } from '../suche.js'
import { addAmounts, readAmount, showAmount, convert } from '../mengen.js'
import { findLink, readLine, readRecipe, toEntries, toItem } from '../rezept.js'

const item = name => CATALOGUE.find(i => i.name === name)

test('every grocery has an icon and a unique name', () => {
  assert.deepEqual(CATALOGUE.filter(i => !ICONS[i.name]).map(i => i.name), [])
  assert.equal(new Set(CATALOGUE.map(i => i.name)).size, CATALOGUE.length)
})

test('search forgives typos and knows other words', () => {
  const first = { vollram: 'Vollrahm', sahne: 'Vollrahm', ruebli: 'Rüebli', karoten: 'Rüebli', blaetterteig: 'Blätterteig', mlich: 'Milch', zwibel: 'Zwiebeln', brocoli: 'Broccoli', paprika: 'Peperoni', eigelb: 'Eier', jogurt: 'Joghurt', spagetti: 'Spaghetti', ei: 'Eier', wc: 'WC-Papier', hänchen: 'Pouletbrust', wasser: 'Mineralwasser', tomatn: 'Tomaten' }
  for (const [typed, name] of Object.entries(first)) assert.equal(search(typed)[0]?.item.name, name, typed)
  assert.deepEqual(search('xyzq'), [])
})

test('typed amounts', () => {
  for (const [text, name, amount] of [['Milch 2 l', 'Milch', '2 l'], ['2 l Milch', 'Milch', '2 l'], ['6 Eier', 'Eier', '6'], ['500g Mehl', 'Mehl', '500g'], ['Frische Pasta', 'Frische Pasta', ''], ['½ Bund Peterli', 'Peterli', '½ Bund'], ['2 Würfel Bouillon', 'Bouillon', '2 Würfel']]) assert.deepEqual(splitAmount(text), { name, amount }, text)
  assert.equal(showAmount(readAmount('6', item('Eier'))), '6 Stück')
  assert.equal(showAmount(readAmount('2', item('Mehl'))), '2 Packungen')
  assert.equal(showAmount(readAmount('1,5 l', item('Milch'))), '1,5 l')
})

test('adding amounts up', () => {
  assert.equal(showAmount(addAmounts({ n: 100, unit: 'g' }, { n: 200, unit: 'g' })), '300 g')
  assert.equal(showAmount(addAmounts({ n: 1, unit: 'kg' }, { n: 500, unit: 'g' })), '1,5 kg')
  assert.equal(showAmount(addAmounts({ n: 1, unit: 'Packung' }, { n: 120, unit: 'g' })), '1 Packung + 120 g')
  assert.equal(showAmount(addAmounts(addAmounts({ n: 1, unit: 'Packung' }, { n: 120, unit: 'g' }), { n: 30, unit: 'g' })), '1 Packung + 150 g')
  assert.equal(addAmounts(null, null), null)
  assert.deepEqual(convert({ n: 500, unit: 'g' }, 'kg'), { n: .5, unit: 'kg' })
})

test('only Cookidoo recipe links are accepted', () => {
  assert.equal(findLink('Schau: https://cookidoo.ch/recipes/recipe/de-CH/r279065?x=1 !'), 'https://cookidoo.ch/recipes/recipe/de-CH/r279065')
  assert.equal(findLink('https://cookidoo.de/recipes/recipe/de-DE/r1'), 'https://cookidoo.de/recipes/recipe/de-DE/r1')
  for (const bad of ['', 'Milch', 'https://cookidoo.ch/', 'https://evil.com/recipes/recipe/de-CH/r1', 'https://cookidoo.ch.evil.com/recipes/recipe/de-CH/r1', 'http://cookidoo.ch/recipes/recipe/de-CH/r1']) assert.equal(findLink(bad), null, bad)
})

test('ingredient lines', () => {
  assert.deepEqual(readLine('1 Gemüsebouillonwürfel (für 0,5 l)'), { name: 'Gemüsebouillon', amount: { n: 1, unit: 'Würfel' } })
  assert.deepEqual(readLine('&frac12; Bund Schnittlauch'), { name: 'Schnittlauch', amount: { n: .5, unit: 'Bund' } })
  assert.deepEqual(readLine('20 - 40 g Orangensaft'), { name: 'Orangensaft', amount: { n: 40, unit: 'g' } })
  assert.deepEqual(readLine('1 geh. TL Fleischbouillonextrakt').amount, { n: 1, unit: 'TL' })
  assert.deepEqual(readLine('1 ½ EL Öl').amount, { n: 1.5, unit: 'EL' })
  assert.deepEqual(readLine(' Olivenöl'), { name: 'Olivenöl', amount: null })
  assert.deepEqual(readLine('4 grosse Zwiebeln').amount, { n: 4, unit: 'Stück' })
})

test('ingredients keep their own name unless they are the same thing', () => {
  assert.equal(toItem('frische Hefe').name, 'Hefe')
  assert.deepEqual([toItem('Mandelmilch').name, toItem('Mandelmilch').icon], ['Mandelmilch', 'Milch'])
  assert.equal(toItem('Blaumohnsamen').section, 'eigenes')
})

const recipes = JSON.parse(readFileSync(new URL('rezepte.json', import.meta.url)))
const page = r => `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', ...r })}</script>`
const list = (r, factor) => Object.fromEntries(toEntries(readRecipe(page(r)).lines, factor).map(e => [e.item.name, (e.home ? '(home) ' : '') + showAmount(e.amount)]))

test('a whole recipe', () => {
  const r = readRecipe(page(recipes.r279065))
  assert.deepEqual([r.name, r.portions, r.portionWord], ['Soledurner Wysuppe (Solothurner Weinsuppe)', 4, 'Portionen'])
  const soup = { 'Rüebli': '100 g', Lauch: '100 g', Weisswein: '3 dl', Bouillon: '1 Würfel', 'Saucen-Halbrahm': '1 dl', Eier: '3 Stück', Paprikapulver: '(home) 1 Prise', Salz: '(home) 1 Prise', Pfeffer: '(home) 1 Prise', Schnittlauch: '½ Bund', 'Blätterteig': '1 Stück' }
  assert.deepEqual(list(recipes.r279065), soup)
  const twice = list(recipes.r279065, 2)
  assert.deepEqual([twice['Rüebli'], twice.Eier, twice.Salz], ['200 g', '6 Stück', '(home) 2 Prisen'])
  assert.equal(list(recipes.r279065, .25).Bouillon, '1 Würfel')
})

test('repeated ingredients are merged, and an egg gives a yolk and a white', () => {
  const strudel = list(recipes.r1228626)
  assert.equal(strudel.Eier, '6 Stück')
  assert.equal(strudel.Butter, '180 g')
  assert.equal(strudel.Zucker, '450 g')
})

test('no line of the sample recipes is lost', () => {
  for (const r of Object.values(recipes)) for (const line of r.recipeIngredient) assert.ok(readLine(line)?.name, line)
})
