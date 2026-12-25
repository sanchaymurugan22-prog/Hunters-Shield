/**
 * The unusual-behaviour detector (an Isolation Forest trained only on normal payments). It knows nothing about
 * scams: it only says how unlike the person's own habits a payment is. So it may raise a green payment to one
 * question (amber), but never stop a payment by itself.
 */
export interface UnusualModel {
  name: string
  habits: string[]
  log: string[]
  norm: number
  marks: number[]
  trees: { f: number[]; t: number[]; l: number[]; r: number[]; v: number[] }[]
}

let model: UnusualModel | null = null
let loading: Promise<UnusualModel | null> | null = null

export function loadUnusualModel(url = '/models/unusual-model.json') {
  loading ??= fetch(url)
    .then((r) => (r.ok ? (r.json() as Promise<UnusualModel>) : null))
    .then((m) => (model = m))
    .catch(() => null)
  return loading
}

/** For tests. */
export function setUnusualForTests(m: UnusualModel | null) {
  model = m
  loading = Promise.resolve(m)
}

/** 1–100: more unusual than this share of normal payments. Undefined until the model has loaded. */
export function unusualness(signals: number[], names: string[]): number | undefined {
  if (!model) return undefined
  const m = model
  const x = m.habits.map((h) => {
    const v = signals[names.indexOf(h)]
    return m.log.includes(h) ? Math.log1p(v) : v
  })
  let depth = 0
  for (const t of m.trees) {
    let i = 0
    // scikit-learn compares in 32-bit, so the app does too.
    while (t.f[i] !== -1) i = Math.fround(x[t.f[i]]) <= t.t[i] ? t.l[i] : t.r[i]
    depth += t.v[i]
  }
  const raw = 2 ** (-depth / m.trees.length / m.norm)
  const above = m.marks.findIndex((mark) => mark > raw)
  return Math.min(100, Math.max(1, above === -1 ? 100 : above))
}
