// Copies the text reader (Tesseract, Apache 2.0) from node_modules into public/ocr, so pictures are read on the
// person's own device and never leave it. Runs before `npm run dev` and `npm run build`.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = join(root, 'public', 'ocr')
mkdirSync(out, { recursive: true })
const files = [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ...['tesseract-core-lstm', 'tesseract-core-simd-lstm', 'tesseract-core-relaxedsimd-lstm'].map((n) => [`tesseract.js-core/${n}.wasm.js`, `${n}.wasm.js`]),
  ...['eng', 'tam', 'hin', 'tel', 'kan', 'mal', 'ben', 'mar'].map((l) => [`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `${l}.traineddata.gz`]),
]
for (const [from, to] of files) {
  const source = [join(root, 'node_modules', from), join(root, '..', 'node_modules', from)].find(existsSync)
  if (!source) throw new Error(`Missing ${from}. Run "npm install" in the frontend folder.`)
  copyFileSync(source, join(out, to))
}
