import { CATALOGUE } from './katalog.js'

// Typo-tolerant search over the catalogue.
export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').trim()

// Edits needed to turn q into the closest beginning of word (swapped neighbours count as one)
function prefixDistance(q, word) {
  let older, prev = Array.from({ length: word.length + 1 }, (_, j) => j)
  for (let i = 1; i <= q.length; i++) {
    const row = [i]
    for (let j = 1; j <= word.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (q[i - 1] !== word[j - 1]))
      if (i > 1 && j > 1 && q[i - 1] === word[j - 2] && q[i - 2] === word[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1)
    }
    older = prev; prev = row
  }
  return Math.min(...prev)
}

function score(q, text) {
  const t = plain(text)
  if (t === q) return 100
  if (t.startsWith(q)) return 90 - Math.min(9, t.length - q.length)
  const words = t.split(/[\s-]+/)
  if (words.some(w => w.startsWith(q))) return 78
  if (q.length > 2 && t.includes(q)) return 70
  const allowed = q.length < 3 ? 0 : q.length < 6 ? 1 : 2
  const d = Math.min(...[t, ...words].map(w => prefixDistance(q, w)))
  return d <= allowed ? 60 - d * 12 + (t[0] === q[0] ? 6 : 0) - Math.min(5, Math.abs(t.length - q.length)) : 0
}

// Returns [{ item, via, score }]: via is the other word that matched, if it was not the name
export function search(text, used = {}) {
  const q = plain(text)
  if (!q) return []
  return CATALOGUE.map(item => {
    let best = { item, via: '', score: score(q, item.name) }
    for (const word of item.also) { const s = score(q, word) - 2; if (s > best.score) best = { item, via: word, score: s } }
    if (best.score > 0) best.rank = best.score + Math.min(6, (used[item.name] || 0) * 2)
    return best
  }).filter(r => r.score > 0).sort((a, b) => b.rank - a.rank || a.item.name.localeCompare(b.item.name, 'de'))
}

// "Milch 2 l", "2 l Milch" and "6 Eier" → name and amount
export function splitAmount(text) {
  const num = '(?:\\d+(?:[.,/]\\d+)?|[½¼¾])', unit = '(?:kg|g|l|dl|cl|ml|stück|stk|pack|packung(?:en)?|bund|würfel|dosen?|flaschen?|beutel|x)'
  const t = text.trim()
  let m = t.match(new RegExp(`^(${num}\\s*(?:${unit}(?=\\s))?)\\s+(.+)$`, 'i'))
  if (m) return { name: m[2], amount: m[1].trim() }
  m = t.match(new RegExp(`^(.+?)\\s+(${num}\\s*${unit}?)$`, 'i'))
  return m ? { name: m[1], amount: m[2].trim() } : { name: t, amount: '' }
}
