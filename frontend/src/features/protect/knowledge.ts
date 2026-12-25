import { useEffect, useState } from 'react'

/**
 * RAG on the phone: searches the same official safety pages as the server (backend/app/rag), so Ask Hunter
 * still answers with a real source and link when the server or the internet is off.
 */
export interface Passage {
  id: string
  publisher: string
  title: string
  url: string
  text: string
  words: string
}

const STOP = new Set(
  'a an the is are was be to of in on for and or i me my you your it this that do does did can how what when who why should if they he she with from at by am have has will not no so we us as under'.split(' '),
)
const COMMON = new Set(['money', 'phone', 'won', 'want', 'best', 'today', 'match', 'bank', 'call', 'message', 'number', 'someone', 'asking', 'asked'])
const MIN_SCORE = 2.2

export const tokens = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{N}\p{M}_]+/gu) ?? [])
    .filter((w) => !STOP.has(w))
    .map((w) => (/^[\x20-\x7f]+$/.test(w) && w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w))

interface Index {
  passages: Passage[]
  docs: Map<string, number>[]
  idf: Map<string, number>
  average: number
}

export function buildIndex(passages: Passage[]): Index {
  const docs = passages.map((p) => {
    const d = new Map<string, number>()
    const words = tokens(p.words)
    for (const w of [...tokens(`${p.title} ${p.text}`), ...words, ...words, ...words]) d.set(w, (d.get(w) ?? 0) + 1)
    return d
  })
  const seen = new Map<string, number>()
  for (const d of docs) for (const w of d.keys()) seen.set(w, (seen.get(w) ?? 0) + 1)
  const idf = new Map([...seen].map(([w, n]) => [w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))]))
  const length = (d: Map<string, number>) => [...d.values()].reduce((a, b) => a + b, 0)
  return { passages, docs, idf, average: docs.reduce((s, d) => s + length(d), 0) / docs.length }
}

const pairs = (w: string) => new Set(Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)))

/** "arested" still finds "arrest". */
function closest(word: string, idf: Map<string, number>) {
  if (idf.has(word)) return word
  if (word.length < 5) return null
  const mine = pairs(word)
  let best: string | null = null
  let top = 0.75
  for (const known of idf.keys()) {
    if (known.length < 4 || Math.abs(known.length - word.length) > 3) continue
    const other = pairs(known)
    const score = (2 * [...mine].filter((p) => other.has(p)).length) / (mine.size + other.size)
    if (score > top) [best, top] = [known, score]
  }
  return best
}

export function searchPassages(index: Index, question: string): Passage[] {
  const asked = new Set(tokens(question).flatMap((t) => closest(t, index.idf) ?? []))
  const hits = index.passages.flatMap((passage, i) => {
    const d = index.docs[i]
    const length = [...d.values()].reduce((a, b) => a + b, 0)
    let score = 0
    for (const w of asked) {
      const n = d.get(w)
      if (n) score += (COMMON.has(w) ? 0.35 : 1) * index.idf.get(w)! * ((n * 2.5) / (n + 1.5 * (0.25 + (0.75 * length) / index.average)))
    }
    return score >= MIN_SCORE ? [{ passage, score }] : []
  })
  hits.sort((a, b) => b.score - a.score)
  return hits.filter((h) => h.score >= hits[0].score * 0.4).map((h) => h.passage)
}

let loaded: Promise<Index | null> | null = null
export function loadKnowledge(url = '/models/knowledge.json') {
  loaded ??= fetch(url)
    .then((r) => (r.ok ? (r.json() as Promise<{ passages: Passage[] }>) : null))
    .then((k) => (k ? buildIndex(k.passages) : null))
    .catch(() => null)
  return loaded
}

/** Finds official advice on this device, without the server. */
export async function findAdvice(question: string): Promise<Passage | null> {
  const index = await loadKnowledge()
  return index ? (searchPassages(index, question)[0] ?? null) : null
}

/** Everything Ask Hunter may answer from, for the "Where answers come from" card. */
export function useSources() {
  const [list, setList] = useState<Passage[]>([])
  useEffect(() => {
    let live = true
    void loadKnowledge().then((k) => live && k && setList(k.passages))
    return () => {
      live = false
    }
  }, [])
  return list
}
