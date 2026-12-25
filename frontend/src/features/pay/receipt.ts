/**
 * The receipt picture: our own design, drawn on the phone, so sharing it sends nothing to a server.
 * It always says that this was a practice payment, so nobody can use it as proof of real money.
 */
export interface ReceiptText {
  brand: string
  title: string
  amount: string
  practice: string
  rows: { label: string; value: string; small?: string }[]
  checked: string
  footer: string
}

const W = 1080
const PAD = 72
const FONT = '"Plus Jakarta Sans Variable", "Noto Sans", system-ui, sans-serif'
const HEAD = '"Sora Variable", "Plus Jakarta Sans Variable", "Noto Sans", system-ui, sans-serif'

function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (c.measureText(next).width <= width) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = word
    // One very long word (a UPI ID): cut it where the line ends.
    while (c.measureText(line).width > width) {
      let n = line.length - 1
      while (n > 1 && c.measureText(line.slice(0, n)).width > width) n--
      lines.push(line.slice(0, n))
      line = line.slice(n)
    }
  }
  if (line) lines.push(line)
  return lines
}

function shield(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s / 48, s / 48)
  c.lineWidth = 3
  c.lineJoin = c.lineCap = 'round'
  c.strokeStyle = '#fff'
  c.stroke(new Path2D('M24 4 L40 10 V22 C40 32 33 40 24 44 C15 40 8 32 8 22 V10 Z'))
  c.stroke(new Path2D('M16.5 23.5 L22 29 L32 18.5'))
  c.restore()
}

export async function drawReceipt(r: ReceiptText): Promise<Blob | null> {
  await document.fonts?.ready
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return null
  const inner = W - PAD * 2 - 96

  // Measure first: names and languages differ in length, and nothing may be cut off.
  c.font = `600 34px ${FONT}`
  const rows = r.rows.map((row) => ({ ...row, lines: wrap(c, row.value, inner) }))
  c.font = `500 28px ${FONT}`
  const small = r.rows.map((row) => (row.small ? wrap(c, row.small, inner) : []))
  c.font = `800 30px ${FONT}`
  const practice = wrap(c, r.practice, inner - 60)
  const rowsHeight = rows.reduce((h, row, i) => h + 44 + row.lines.length * 46 + small[i].length * 38 + 34, 0)
  const cardTop = 560
  const cardHeight = 60 + practice.length * 42 + 60 + 40 + rowsHeight + 76
  const H = cardTop + cardHeight + 150
  canvas.width = W
  canvas.height = H

  // Night sky with a warm glow, like the app's payment cards.
  const sky = c.createLinearGradient(0, 0, W, H)
  sky.addColorStop(0, '#070d2e')
  sky.addColorStop(0.55, '#142273')
  sky.addColorStop(1, '#3b1a86')
  c.fillStyle = sky
  c.fillRect(0, 0, W, H)
  const glow = c.createRadialGradient(W, 0, 0, W, 0, 760)
  glow.addColorStop(0, 'rgba(255,153,51,0.42)')
  glow.addColorStop(1, 'rgba(255,153,51,0)')
  c.fillStyle = glow
  c.fillRect(0, 0, W, 760)

  shield(c, PAD - 6, 62, 78)
  c.textBaseline = 'alphabetic'
  c.fillStyle = '#fff'
  c.font = `800 38px ${HEAD}`
  c.fillText(r.brand, PAD + 84, 114)
  const line = c.createLinearGradient(PAD + 84, 0, PAD + 84 + 150, 0)
  line.addColorStop(0.33, '#ff9933')
  line.addColorStop(0.34, '#ffffff')
  line.addColorStop(0.66, '#ffffff')
  line.addColorStop(0.67, '#16a34a')
  c.fillStyle = line
  c.fillRect(PAD + 84, 130, 150, 6)

  c.fillStyle = '#7ee2b0'
  c.font = `700 40px ${FONT}`
  c.fillText(r.title, PAD, 268)
  c.fillStyle = '#fff'
  let size = 150
  do {
    c.font = `800 ${size}px ${HEAD}`
    size -= 6
  } while (c.measureText(r.amount).width > W - PAD * 2 && size > 60)
  c.fillText(r.amount, PAD - 4, 430)

  // The paper, with a torn lower edge.
  const x = PAD
  const w = W - PAD * 2
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(x, cardTop + 40)
  c.quadraticCurveTo(x, cardTop, x + 40, cardTop)
  c.lineTo(x + w - 40, cardTop)
  c.quadraticCurveTo(x + w, cardTop, x + w, cardTop + 40)
  c.lineTo(x + w, cardTop + cardHeight)
  const teeth = 26
  for (let i = 1; i <= teeth; i++) c.lineTo(x + w - (w / teeth) * i, cardTop + cardHeight + (i % 2 ? 22 : 0))
  c.closePath()
  c.fill()

  let y = cardTop + 48
  c.fillStyle = '#fff1df'
  c.beginPath()
  c.roundRect(x + 48, y, w - 96, practice.length * 42 + 44, 22)
  c.fill()
  c.fillStyle = '#9a3b00'
  c.font = `800 30px ${FONT}`
  practice.forEach((l, i) => c.fillText(l, x + 78, y + 52 + i * 42))
  y += practice.length * 42 + 44 + 56

  rows.forEach((row, i) => {
    c.fillStyle = '#5b6478'
    c.font = `600 27px ${FONT}`
    c.fillText(row.label, x + 48, y)
    y += 46
    c.fillStyle = '#111840'
    c.font = `700 34px ${FONT}`
    row.lines.forEach((l) => {
      c.fillText(l, x + 48, y)
      y += 46
    })
    c.fillStyle = '#5b6478'
    c.font = `500 28px ${FONT}`
    small[i].forEach((l) => {
      c.fillText(l, x + 48, y - 6)
      y += 38
    })
    y += 32
  })
  c.fillStyle = '#0b7a3b'
  c.font = `700 29px ${FONT}`
  c.fillText(r.checked, x + 48, cardTop + cardHeight - 46)

  c.fillStyle = '#c7d2fe'
  c.font = `600 30px ${FONT}`
  c.textAlign = 'center'
  c.fillText(r.footer, W / 2, H - 58)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
