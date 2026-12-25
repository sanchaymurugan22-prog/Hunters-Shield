/**
 * Reads the words in a screenshot on this device (Tesseract). The picture is never uploaded: it may show names,
 * numbers and account details. The first use downloads the reader and the language files, then it works offline.
 */
const LANGS: Record<string, string> = { en: 'eng', ta: 'eng+tam', hi: 'eng+hin', te: 'eng+tel', kn: 'eng+kan', ml: 'eng+mal', bn: 'eng+ben', mr: 'eng+mar' }

/** Small or dark screenshots read better when enlarged, in grey, with dark text on white. */
async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(file)
  const scale = Math.min(3, Math.max(1, 1400 / image.width), 3000 / Math.max(image.height, 1) > 1 ? 3 : 1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const d = pixels.data
  let sum = 0
  for (let i = 0; i < d.length; i += 4) {
    const grey = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    d[i] = d[i + 1] = d[i + 2] = grey
    sum += grey
  }
  if (sum / (d.length / 4) < 110) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i]
  ctx.putImageData(pixels, 0, 0)
  return canvas
}

async function read(canvas: HTMLCanvasElement, langs: string, onProgress?: (percent: number) => void) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(langs.split('+'), 1, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr',
    langPath: '/ocr',
    workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.(Math.round(m.progress * 100))
    },
  })
  try {
    const { data } = await worker.recognize(canvas)
    return { text: data.text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), confidence: data.confidence }
  } finally {
    await worker.terminate()
  }
}

/** Below this, the picture is probably in another language than the app's: try them all. */
const UNSURE = 70
const EVERY = 'eng+tam+hin+tel+kan+mal+ben'

export async function readPicture(file: Blob, lang: string, onProgress?: (percent: number) => void): Promise<string> {
  const canvas = await prepare(file)
  const first = await read(canvas, LANGS[lang] ?? 'eng', onProgress)
  if (first.confidence >= UNSURE) return first.text
  const all = await read(canvas, EVERY, onProgress).catch(() => first)
  return all.confidence > first.confidence ? all.text : first.text
}
