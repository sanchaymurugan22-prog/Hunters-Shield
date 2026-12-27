import { useSyncExternalStore } from 'react'

/**
 * Runs the Shield model (trained in the ML System folder) right here in the browser, so a
 * payment is judged in milliseconds, even offline, and no payment details leave the phone.
 * It also explains each score: how much each signal pushed it up or down.
 */
export interface ShieldModel {
  name: string
  features: string[]
  base_margin: number
  trees: { f: number[]; t: number[]; l: number[]; r: number[]; m: number[]; v: number[]; c: number[] }[]
}

interface Prepared extends ShieldModel {
  /** Expected value at every node, worked out once from the leaves and how many payments reached each node. */
  expected: number[][]
}

export interface MlResult {
  /** 0–100, like the Shield Score. */
  score: number
  probability: number
  /** Signal name → how much it moved the score (log-odds). Positive = more like a scam. */
  contributions: Record<string, number>
}

export function prepare(model: ShieldModel): Prepared {
  const expected = model.trees.map((t) => {
    const e = new Array<number>(t.f.length).fill(0)
    const visit = (i: number): number => {
      if (t.f[i] === -1) return (e[i] = t.v[i])
      const l = visit(t.l[i])
      const r = visit(t.r[i])
      const cl = t.c[t.l[i]] || 1
      const cr = t.c[t.r[i]] || 1
      return (e[i] = (cl * l + cr * r) / (cl + cr))
    }
    visit(0)
    return e
  })
  return { ...model, expected }
}

export function predict(model: Prepared, x: number[]): MlResult {
  let margin = model.base_margin
  const contrib = new Array<number>(model.features.length).fill(0)
  model.trees.forEach((t, ti) => {
    const e = model.expected[ti]
    let i = 0
    while (t.f[i] !== -1) {
      const v = x[t.f[i]]
      const next = (Number.isNaN(v) && t.m[i] === 1) || v < t.t[i] ? t.l[i] : t.r[i]
      contrib[t.f[i]] += e[next] - e[i]
      i = next
    }
    margin += t.v[i]
  })
  const probability = 1 / (1 + Math.exp(-margin))
  return {
    probability,
    score: Math.min(99, Math.max(1, Math.round(probability * 100))),
    contributions: Object.fromEntries(model.features.map((f, k) => [f, contrib[k]])),
  }
}

let loaded: Promise<Prepared | null> | null = null
let ready: Prepared | null = null

/** Loads the model once. Until it arrives (or if it can't), the clear rules decide on their own. */
export function loadModel(url = '/models/shield-model.json'): Promise<Prepared | null> {
  loaded ??= fetch(url)
    .then((r) => (r.ok ? (r.json() as Promise<ShieldModel>) : null))
    .then((m) => (ready = m ? prepare(m) : null))
    .catch(() => null)
  return loaded
}

/** True once the model is here, so a score made before that is worked out again. */
export function useModelReady() {
  return useSyncExternalStore(
    (changed) => {
      let watching = true
      void loadModel().then(() => watching && changed())
      return () => {
        watching = false
      }
    },
    () => ready !== null,
  )
}

export function modelIfReady() {
  return ready
}

/** For tests. */
export function setModelForTests(model: ShieldModel | null) {
  ready = model ? prepare(model) : null
  loaded = Promise.resolve(ready)
}
