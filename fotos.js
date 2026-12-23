// Product photos from Open Food Facts: collected ones for the catalogue, a live search for everything else.
let collected
const load = () => collected ??= fetch('fotos.json').then(r => r.json()).catch(e => { collected = null; throw e })
const live = new Map()

export async function photosFor(item, shop) {
  const known = (await load())[item.icon || item.name]
  if (known) return (known[shop] || []).map(([name, path]) => ({ name, img: 'https://images.openfoodfacts.org/images/products/' + path }))
  if (item.section === 'haushalt') return [] // a food database has none
  const key = shop + item.name
  if (!live.has(key)) {
    const words = item.name.replace(/[^\p{L}\p{N} -]/gu, ' ').trim()
    const query = new URLSearchParams({ q: `${words} stores:"${shop}" countries:"en:switzerland"`, langs: 'de,fr,it,en', page_size: '8', fields: 'product_name,image_front_url' })
    const r = await fetch('https://search.openfoodfacts.org/search?' + query, { signal: AbortSignal.timeout(10000) })
    if (!r.ok) throw new Error('search failed')
    live.set(key, ((await r.json()).hits || []).filter(h => h.product_name && h.image_front_url?.startsWith('https://images.openfoodfacts.org/')).map(h => ({ name: h.product_name, img: h.image_front_url })))
  }
  return live.get(key)
}
