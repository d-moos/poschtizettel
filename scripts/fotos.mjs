// Collects product photo links for the catalogue from Open Food Facts into fotos.json.
// Run now and then to refresh: node scripts/fotos.mjs
import { writeFileSync } from 'node:fs'
import { CATALOGUE } from '../katalog.js'
// item: [category in Open Food Facts, words a product name must contain, words it must not contain]
const LOOKUP = {
  'Rüebli': ['carrots', /carot|karott|r[uü]ebli/, /jus|saft|salat/], 'Zwiebeln': ['onions', /zwiebel|oignon|cipoll/, /frit|röst|soup/], 'Knoblauch': ['garlic', /knobl|ail|aglio/], 'Kartoffeln': ['potatoes', /kartoff|pomme|patat/, /frit|chips|gratin/],
  'Tomaten': ['tomatoes', /tomat|pomodor/, /pel|püree|sauce|hach|séch|getrock|concass/], 'Cherrytomaten': ['cherry-tomatoes', /./], 'Champignons': ['mushrooms', /champi|pilz|funghi/, /sauce|soup/], 'Spinat': ['spinachs', /spinat|[eé]pinard|spinaci/], 'Broccoli': ['broccoli', /./], 
  'Avocado': ['avocados', /./], 'Äpfel': ['apples', /apfel|äpfel|pomme|gala|braeburn/, /mus|saft|jus|compot|chips|ring/], 'Bananen': ['bananas', /./, /chips|séch/], 'Heidelbeeren': ['blueberries', /./], 'Himbeeren': ['raspberries', /./], 'Erdbeeren': ['strawberries', /./], 'Mango': ['mangoes', /./],
  'Ruchbrot': ['breads', /ruch|bauern|landbrot|rusti|campagne/], 'Zopf': ['breads', /zopf|tress/], 'Vollkornbrot': ['breads', /vollkorn|complet|integral/], 'Toastbrot': ['sliced-breads', /toast/], 'Gipfeli': ['croissants', /gipfel|croissant/], 'Baguette': ['baguettes', /./], 'Knäckebrot': ['crispbreads', /./],
  'Milch': ['milks', /vollmilch|voumi|trinkmilch|entier|drink/, /ch[eè]vre|brebis|choco|protein|caf/], 'Hafermilch': ['oat-based-drinks', /./, /barista caf|choco/],
  'Vollrahm': ['creams', /vollrahm|enti[eè]re|intera/, /demi|halb|mascarpone/], 'Halbrahm': ['creams', /halbrahm|demi/, /kaffee|caf[eé]/], 'Saucen-Halbrahm': ['creams', /sauce/], 'Sauerrahm': ['creams', /sauer|acidul|aigre|fra[iî]che/], 'Kaffeerahm': ['creams', /kaffee|caf[eé]/],
  'Eier': ['eggs', /eier|oeufs|œufs|uova/, /p[aâ]ques|oster|schoko|picknick/], 'Butter': ['butters', /kochbutter|beurre$|^butter|die butter|cuisine|choix/, /peanut|cacahu|margarine|protein|herb/], 'Margarine': ['margarines', /./], 'Joghurt': ['yogurts', /nature|naturel/], 'Quark': ['quarks', /quark|s[eé]r[eé]/], 'Hüttenkäse': ['cottage-cheeses', /./],
  'Frischkäse': ['cream-cheeses', /./], 'Mascarpone': ['mascarpone', /./], 'Mozzarella': ['mozzarella', /mozz/], 'Parmesan': ['parmigiano-reggiano', /./], 'Reibkäse': ['grated-cheese', /./], 'Emmentaler': ['emmentaler', /./], 
  'Feta': ['feta', /./], 'Blätterteig': ['puff-pastry-sheets', /./], 'Kuchenteig': ['pie-dough', /kuchen|bris|gâteau|mürb/], 'Pizzateig': ['pizza-dough', /./], 'Frische Pasta': ['stuffed-pastas', /./], 'Tofu': ['tofu', /tofu/], 'Hummus': ['hummus', /./],
  'Pouletbrust': ['chicken-breasts', /./], 'Hackfleisch': ['ground-meats', /./], 'Rindfleisch': ['beef', /rind|b(oe|œ)uf|manzo/, /hack|hach|chips|jerky/], 'Speckwürfeli': ['lardons', /./], 'Schinken': ['hams', /schinken|jambon|prosciutto/], 'Salami': ['salami', /salami/], 'Bratwurst': ['sausages', /bratwurst|rôtir/], 'Wienerli': ['sausages', /wienerli|vienne/], 'Lachs': ['salmons', /lachs|saumon|salmon/], 'Crevetten': ['shrimps', /./],
  'Hörnli': ['pastas', /h[oö]rnli|cornettes/], 'Spaghetti': ['spaghetti', /spag/], 'Penne': ['penne', /penne/], 'Reis': ['rices', /reis|riz|riso/, /risotto|waff|galett|drink/], 'Risottoreis': ['rices', /risotto|arborio|carnaroli/], 'Linsen': ['lentils', /linsen|lentil|lenticc/, /chips|soup/], 'Kichererbsen': ['chickpeas', /kicher|chiche|ceci/, /hum|chips/],
  'Bouillon': ['broths', /./], 'Mehl': ['flours', /./], 'Maizena': ['corn-starch', /./], 'Zucker': ['sugars', /zucker|sucre|zucchero/, /vanill|puder|glace/], 'Puderzucker': ['powdered-sugars', /./], 'Salz': ['salts', /./], 'Pfeffer': ['peppers', /pfeffer|poivre|pepe/], 'Paprikapulver': ['paprika', /./], 'Zimt': ['cinnamon', /./], 'Muskatnuss': ['nutmeg', /./], 'Currypulver': ['curry-powders', /./], 
  'Olivenöl': ['olive-oils', /./], 'Rapsöl': ['rapeseed-oils', /./], 'Essig': ['vinegars', /./], 'Tomatenpüree': ['tomato-pastes', /./], 'Pesto': ['pestos', /pesto/], 'Senf': ['mustards', /./], 'Sojasauce': ['soy-sauces', /./], 'Mayonnaise': ['mayonnaises', /./], 'Ketchup': ['ketchup', /ketchup/], 'Thon': ['tunas', /./, /salat|pizza/],
  'Haferflocken': ['rolled-oats', /./], 'Müesli': ['mueslis', /./], 'Konfitüre': ['jams', /./], 'Honig': ['honeys', /./], 'Nutella': ['hazelnut-spreads', /./], 'Erdnussbutter': ['peanut-butters', /./], 'Schokolade': ['chocolates', /choco|schoko/], 'Guetzli': ['biscuits', /./], 'Chips': ['potato-crisps', /./], 'Nüsse': ['nuts', /./], 'Mandeln': ['almonds', /mandel|amande|mandorl/, /lait|milch|drink/], 'Sultaninen': ['raisins', /./], 'Kaffee': ['coffees', /./], 'Tee': ['teas', /./, /ice|eis/],
  'Mineralwasser': ['mineral-waters', /./], 'Cola': ['colas', /cola/], 'Eistee': ['iced-teas', /./], 'Orangensaft': ['orange-juices', /./], 'Apfelsaft': ['apple-juices', /./], 'Sirup': ['syrups', /sir[uo]p/], 'Bier': ['beers', /./], 'Weisswein': ['white-wines', /./], 'Rotwein': ['red-wines', /./], 'Prosecco': ['sparkling-wines', /./],
  'Pommes frites': ['frozen-fries', /./], 'Erbsen': ['peas', /erbs|pois|pisell/, /chiche|kicher|chips/], 'Tiefkühlgemüse': ['frozen-vegetables', /./], 'Tiefkühlpizza': ['frozen-pizzas', /./], 'Fischstäbli': ['fish-fingers', /./], 'Glace': ['ice-creams', /./],
  // No usable category: "?" searches product names instead
  'Raclettekäse': ['?raclette', /raclette/, /gew|épice|set/], 'Fonduemischung': ['?fondue', /fondue|fondu /, /chinoise|bourg|fleisch|viande|boeuf|sauce/], 'Gruyère': ['?gruyère', /gruy[eè]re|greyerzer/, /fondue|lait|yogh?ou?rt|cr[eè]me|milch/], 'Appenzeller': ['?appenzeller', /appenzeller/, /fondue|biber|bier/], 'Wraps': ['?wrap', /wrap|tortilla/, /poulet|chicken|falafel|thon/], 'Cervelat': ['?cervelat', /cervelas|cervelat/], 'Couscous': ['?couscous', /cous/, /salat/], 'Polenta': ['?polenta', /polenta/, /chips/], 'Randen': ['?randen', /rande|betterave/], 'Hefe': ['?hefe', /hefe|levure/], 'Backpulver': ['?backpulver', /backpulver|poudre/], 'Vanillezucker': ['?vanillezucker', /vanil/], 'Pelati': ['?pelati', /pelat|pelées|tomat/], 'Kokosmilch': ['?coco', /lait de coco|kokosmilch|coconut milk/], 'Rivella': ['?rivella', /rivella/], 'Lauch': ['?lauch', /lauch|poireau/],
}
const unknown = Object.keys(LOOKUP).filter(n => !CATALOGUE.some(i => i.name === n))
if (unknown.length) throw new Error('Not in the catalogue: ' + unknown)

const cache = new Map()
async function products(category, shop) {
  const key = category + shop
  if (!cache.has(key)) cache.set(key, (async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await fetch('https://search.openfoodfacts.org/search?' + new URLSearchParams({ q: `${category[0] === '?' ? category.slice(1) : `categories:"en:${category}"`} stores:"${shop}" countries:"en:switzerland"`, page_size: '80', langs: 'de,fr,it,en', fields: 'code,product_name,image_front_url' }), { headers: { 'user-agent': 'ShoppingListPrototype/1.0' }, signal: AbortSignal.timeout(12000) })
        if (r.ok) return ((await r.json()).hits || []).filter(h => h.image_front_url && h.product_name)
      } catch {}
      await new Promise(r => setTimeout(r, 1500))
    }
    console.log('FAILED', category, shop); return []
  })())
  return cache.get(key)
}
const out = {}
await Promise.all(['coop', 'migros'].map(async shop => {
  for (const [name, [category, good, bad = /^\b$/]] of Object.entries(LOOKUP)) {
    const seen = new Set()
    const hits = (await products(category, shop)).filter(h => { const n = h.product_name.toLowerCase(); return good.test(n) && !bad.test(n) && !seen.has(n) && seen.add(n) })
    if (hits.length) (out[name] ??= {})[shop] = hits.slice(0, 8).map(h => [h.product_name.replace(/\s+/g, ' ').trim(), h.image_front_url.replace('https://images.openfoodfacts.org/images/products/', '')])
    await new Promise(r => setTimeout(r, 120))
  }
}))
writeFileSync(new URL('../fotos.json', import.meta.url), JSON.stringify(out))
const count = shop => Object.values(out).filter(o => o[shop]).length
console.log(`photos for ${Object.keys(out).length} items (Coop ${count('coop')}, Migros ${count('migros')}) of ${CATALOGUE.length}`)
console.log('none:', Object.keys(LOOKUP).filter(n => !out[n]).join(', '))
