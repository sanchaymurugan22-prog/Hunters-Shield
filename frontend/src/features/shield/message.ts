/**
 * The scam-message model (trained in the ML System folder) running on the phone: it reads a message in any of
 * the app's languages and says how much it sounds like a scam. Nothing is sent anywhere, and it works offline.
 * The steps here match ML System/hunter_ml/text.py exactly (checked by message.test.ts).
 */
export interface MessageModel {
  name: string
  size: number
  scale: number
  bias: number
  /** One signed byte per letter group, base64. */
  weights: string
}

interface Prepared {
  size: number
  scale: number
  bias: number
  w: Int8Array
}

const LINK = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|in|org|net|co|cc|info|xyz|app|link|site|online|top|io|me|ly|sbi|apk)(?:\/\S*)?/g
const OFFICIAL =
  /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:gov\.in|nic\.in|bank\.in|rbi\.org\.in|npci\.org\.in|sbi\.co\.in|onlinesbi\.sbi|hdfcbank\.com|icicibank\.com|axisbank\.com|amazon\.in|flipkart\.com|irctc\.co\.in|swiggy\.com|zomato\.com|google\.com|paytm\.com|phonepe\.com)(?:\/|$)/
const BREAK = /[\s.,!?;:()[\]{}"'“”‘’|*_<>=\-–—।]+/
const HIDDEN = /\u00ad|\u200b|\u2060|\ufeff/g
const encoder = new TextEncoder()

const clean = (text: string) =>
  text
    .normalize('NFKC')
    .replace(HIDDEN, '')
    .toLowerCase()
    .replace(LINK, (m) => (OFFICIAL.test(m) ? ' xofficialx ' : ' xlinkx '))
    .replace(/[0-9]/g, '0')

function fnv(s: string, size: number) {
  let h = 0x811c9dc5
  for (const b of encoder.encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0
  return h % size
}

function pieces(word: string) {
  // Array.from keeps each character whole, as Python does.
  const w = Array.from(`<${word}>`)
  const out = [`w:${word}`]
  for (const n of [3, 4]) for (let i = 0; i + n <= w.length; i++) out.push(w.slice(i, i + n).join(''))
  return out
}

export function prepareMessageModel(m: MessageModel): Prepared {
  const raw = atob(m.weights)
  return { size: m.size, scale: m.scale, bias: m.bias, w: Int8Array.from(raw, (c) => c.charCodeAt(0)) }
}

export interface MessageResult {
  /** 0–1: how much it sounds like a scam. */
  probability: number
  /** The words that pushed the answer towards "scam", strongest first. */
  words: string[]
}

export function readMessage(model: Prepared, text: string): MessageResult {
  const words = clean(text).split(BREAK).filter(Boolean).slice(0, 200)
  const ids = new Set<number>()
  const byWord = new Map<string, number>()
  words.forEach((word, i) => {
    let push = 0
    for (const p of pieces(word)) {
      const id = fnv(p, model.size)
      ids.add(id)
      push += model.w[id]
    }
    byWord.set(word, push)
    if (words[i + 1]) ids.add(fnv(`b:${word} ${words[i + 1]}`, model.size))
  })
  const size = ids.size ? 1 / Math.sqrt(ids.size) : 0
  let sum = 0
  for (const id of ids) sum += model.w[id]
  return {
    probability: 1 / (1 + Math.exp(-(model.bias + sum * model.scale * size))),
    words: [...byWord]
      .filter(([w, v]) => v > 40 && w.length > 2 && !/^0+$|^x(link|official)x$/.test(w))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([w]) => w),
  }
}

let loaded: Promise<Prepared | null> | null = null
export function loadMessageModel(url = '/models/message-model.json') {
  loaded ??= fetch(url)
    .then((r) => (r.ok ? (r.json() as Promise<MessageModel>) : null))
    .then((m) => (m ? prepareMessageModel(m) : null))
    .catch(() => null)
  return loaded
}
