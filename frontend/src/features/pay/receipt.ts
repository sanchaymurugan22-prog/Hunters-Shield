import { initials } from '../../lib/initials'

/**
 * The receipt picture, in the look of the splash screen: night sky, engraved chakras, the glowing shield.
 * It is drawn on the phone, so sharing it sends nothing to a server. It always says that this was a
 * practice payment, so nobody can use it as proof of real money.
 */
export interface ReceiptText {
  brand: string
  title: string
  amount: string
  practice: string
  to: { label: string; name: string; small?: string }
  from: { label: string; name: string; small?: string }
  when: { label: string; value: string }
  reference: { label: string; value: string }
  note?: { label: string; value: string }
  checked: string
  footer: string
}

type C = CanvasRenderingContext2D

const W = 1080
const X = 64
const CARD = W - X * 2
const IN = X + 56
const INNER = CARD - 112
// The app's own fonts first; the phone's fonts only for scripts that ours don't have.
const SANS = '"Plus Jakarta Sans", "Noto Sans", system-ui, sans-serif'
const HEAD = 'Sora, "Plus Jakarta Sans", "Noto Sans", system-ui, sans-serif'
const MONEY = 'Fraunces, "Noto Serif", Georgia, serif'

function wrap(c: C, text: string, width: number) {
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

function gradient(c: C, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  stops.forEach(([at, colour]) => g.addColorStop(at, colour))
  return g
}

function glow(c: C, x: number, y: number, r: number, rgb: string, strength: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${rgb},${strength})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

/** One of the app's line patterns, in the colour and size needed. */
async function pattern(name: string, w: number, h: number, colour?: string): Promise<HTMLImageElement | null> {
  try {
    let svg = await (await fetch(`/patterns/${name}.svg`)).text()
    svg = svg.replace('<svg ', `<svg width="${w}" height="${h}" `)
    if (colour) svg = svg.replaceAll('#fff', colour)
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    const image = new Image()
    image.src = url
    await image.decode()
    URL.revokeObjectURL(url)
    return image
  } catch {
    return null
  }
}

const SHIELD = 'M24 4 L40 10 V22 C40 32 33 40 24 44 C15 40 8 32 8 22 V10 Z'

/** The app icon from the splash screen: a lit blue tile with a tricolour ring. */
function appTile(c: C, cx: number, cy: number, size: number) {
  const x = cx - size / 2
  const y = cy - size / 2
  glow(c, cx, cy, size * 1.5, '255,153,51', 0.5)
  const ring = c.createConicGradient ? c.createConicGradient((210 - 90) * (Math.PI / 180), cx, cy) : null
  const colours = ['#ff9933', '#ffffff', '#138808', '#1d4ed8', '#6d28d9', '#ff9933']
  colours.forEach((colour, i) => ring?.addColorStop(i / 5, colour))
  c.fillStyle = ring ?? '#ff9933'
  c.beginPath()
  c.roundRect(x, y, size, size, size * 0.29)
  c.fill()
  const b = 7
  c.beginPath()
  c.roundRect(x + b, y + b, size - b * 2, size - b * 2, size * 0.265)
  const lit = c.createRadialGradient(x + size * 0.3, y + size * 0.2, 0, x + size * 0.3, y + size * 0.2, size * 0.95)
  lit.addColorStop(0, '#5b86ff')
  lit.addColorStop(0.45, '#1d4ed8')
  lit.addColorStop(1, '#4c1d95')
  c.fillStyle = lit
  c.fill()
  c.save()
  const s = (size * 0.57) / 48
  c.translate(cx - 24 * s, cy - 24 * s)
  c.scale(s, s)
  c.strokeStyle = '#fff'
  c.lineWidth = 3
  c.lineCap = c.lineJoin = 'round'
  c.stroke(new Path2D(SHIELD))
  c.beginPath()
  c.arc(24, 23, 6.5, 0, Math.PI * 2)
  c.stroke()
  c.stroke(new Path2D('M24 11.5v5M24 29.5v5M12.5 23h5M30.5 23h5'))
  c.restore()
}

function shieldCheck(c: C, x: number, y: number, size: number, colour: string) {
  c.save()
  c.translate(x, y)
  c.scale(size / 48, size / 48)
  c.strokeStyle = colour
  c.lineWidth = 4
  c.lineCap = c.lineJoin = 'round'
  c.stroke(new Path2D(SHIELD))
  c.stroke(new Path2D('M16.5 23.5 L22 29 L32 18.5'))
  c.restore()
}

/** Text in the middle, made smaller until it fits. */
function centred(c: C, text: string, y: number, weight: number, size: number, family: string, max = W - 140) {
  do {
    c.font = `${weight} ${size}px ${family}`
    size -= 2
  } while (c.measureText(text).width > max && size > 26)
  c.textAlign = 'center'
  c.fillText(text, W / 2, y)
  c.textAlign = 'left'
}

export async function drawReceipt(r: ReceiptText): Promise<Blob | null> {
  // The fonts must be ready before drawing, or the phone would use its own.
  await Promise.all([`700 40px Fraunces`, `800 40px Sora`, `500 40px "Plus Jakarta Sans"`, `700 40px "Plus Jakarta Sans"`].map((f) => document.fonts?.load(f, 'A₹1').catch(() => [])))
  const [chakra, chakraInk, waves] = await Promise.all([pattern('rosette', 1500, 1500), pattern('rosette', 900, 900, '#3a2bb0'), pattern('waves-light', 960, 480)])

  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return null

  // ---------- measure: names and languages differ in length, and nothing may be cut off ----------
  const TEXT = IN + 124
  const textWidth = INNER - 124
  const people = [r.to, r.from].map((p) => {
    c.font = `700 42px ${SANS}`
    const name = wrap(c, p.name, textWidth)
    c.font = `500 30px ${SANS}`
    const small = p.small ? wrap(c, p.small, textWidth) : []
    return { ...p, nameLines: name, smallLines: small, height: Math.max(104, 40 + name.length * 50 + small.length * 40) }
  })
  c.font = `700 34px ${SANS}`
  const half = INNER / 2 - 20
  const whenLines = wrap(c, r.when.value, half)
  const refLines = wrap(c, r.reference.value, half)
  const noteLines = r.note ? wrap(c, r.note.value, INNER) : []
  c.font = `700 30px ${SANS}`
  const checkedLines = wrap(c, r.checked, INNER - 110)

  const cardTop = 888
  const gap = 46
  const tear = cardTop + 62 + people[0].height + gap + people[1].height + 48
  const detailsHeight = 44 + Math.max(whenLines.length, refLines.length) * 46
  const noteHeight = r.note ? 34 + 44 + noteLines.length * 46 : 0
  const seal = 56 + checkedLines.length * 40
  const cardBottom = tear + 62 + detailsHeight + noteHeight + 34 + seal + 48
  const H = cardBottom + 150
  canvas.width = W
  canvas.height = H

  // ---------- night sky, waves and chakras ----------
  c.fillStyle = gradient(c, 0, 0, W * 0.5, H, [[0, '#060c2b'], [0.42, '#111f66'], [0.75, '#1f1668'], [1, '#3a1a6e']])
  c.fillRect(0, 0, W, H)
  glow(c, W, H, 900, '180,60,140', 0.3)
  glow(c, 0, 380, 760, '40,90,235', 0.32)
  if (waves) for (let y = 0; y < H; y += 480) for (let x = 0; x < W; x += 960) c.drawImage(waves, x, y, 960, 480)
  const TILE = 270
  if (chakra) {
    c.save()
    c.globalAlpha = 0.46
    c.drawImage(chakra, W / 2 - 700, TILE + 60 - 700, 1400, 1400)
    c.globalAlpha = 0.4
    c.translate(W / 2, TILE + 60)
    c.rotate(0.12)
    c.drawImage(chakra, -370, -370, 740, 740)
    c.restore()
  }

  // ---------- brand, result and amount ----------
  appTile(c, W / 2, TILE - 74, 200)
  c.fillStyle = gradient(c, 0, 336, 0, 392, [[0, '#ffffff'], [1, '#ffe2a8']])
  centred(c, r.brand, 386, 800, 54, HEAD)
  c.fillStyle = gradient(c, W / 2 - 170, 0, W / 2 + 170, 0, [[0.04, 'rgba(255,153,51,0)'], [0.24, '#ff9933'], [0.5, '#ffffff'], [0.76, '#22a447'], [0.96, 'rgba(34,164,71,0)']])
  c.fillRect(W / 2 - 170, 418, 340, 6)

  c.font = `700 36px ${SANS}`
  const titleWidth = c.measureText(r.title).width
  const pill = titleWidth + 124
  c.fillStyle = 'rgba(20,150,85,0.95)'
  c.beginPath()
  c.roundRect(W / 2 - pill / 2, 470, pill, 76, 38)
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,0.35)'
  c.lineWidth = 2
  c.stroke()
  const tick = W / 2 - pill / 2 + 50
  c.strokeStyle = '#fff'
  c.lineWidth = 5
  c.lineCap = c.lineJoin = 'round'
  c.stroke(new Path2D(`M${tick - 14} 509 L${tick - 3} 520 L${tick + 16} 497`))
  c.fillStyle = '#fff'
  c.textBaseline = 'middle'
  c.fillText(r.title, tick + 36, 509)
  c.textBaseline = 'alphabetic'

  c.save()
  c.shadowColor = 'rgba(255,190,90,0.45)'
  c.shadowBlur = 46
  c.fillStyle = gradient(c, 0, 590, 0, 740, [[0, '#ffffff'], [0.55, '#fff4d8'], [1, '#ffd27a']])
  centred(c, r.amount, 718, 700, 164, MONEY)
  c.restore()

  let practiceSize = 32
  do c.font = `700 ${practiceSize--}px ${SANS}`
  while (c.measureText(r.practice).width > W - 230 && practiceSize > 20)
  const label = c.measureText(r.practice).width + 72
  c.fillStyle = 'rgba(8,12,46,0.86)'
  c.beginPath()
  c.roundRect(W / 2 - label / 2, 768, label, 66, 33)
  c.fill()
  c.strokeStyle = 'rgba(255,178,90,0.75)'
  c.lineWidth = 2
  c.stroke()
  c.fillStyle = '#ffd9a6'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(r.practice, W / 2, 802)
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'

  // ---------- the ticket ----------
  const R = 44
  const NOTCH = 24
  const ticket = new Path2D()
  ticket.moveTo(X + R, cardTop)
  ticket.lineTo(X + CARD - R, cardTop)
  ticket.arcTo(X + CARD, cardTop, X + CARD, cardTop + R, R)
  ticket.lineTo(X + CARD, tear - NOTCH)
  ticket.arc(X + CARD, tear, NOTCH, -Math.PI / 2, Math.PI / 2, true)
  ticket.lineTo(X + CARD, cardBottom - R)
  ticket.arcTo(X + CARD, cardBottom, X + CARD - R, cardBottom, R)
  ticket.lineTo(X + R, cardBottom)
  ticket.arcTo(X, cardBottom, X, cardBottom - R, R)
  ticket.lineTo(X, tear + NOTCH)
  ticket.arc(X, tear, NOTCH, Math.PI / 2, -Math.PI / 2, true)
  ticket.lineTo(X, cardTop + R)
  ticket.arcTo(X, cardTop, X + R, cardTop, R)
  ticket.closePath()
  c.save()
  c.shadowColor = 'rgba(3,6,30,0.6)'
  c.shadowBlur = 70
  c.shadowOffsetY = 30
  c.fillStyle = '#fff'
  c.fill(ticket)
  c.restore()
  c.save()
  c.clip(ticket)
  c.fillStyle = gradient(c, X, cardTop, X + CARD, cardBottom, [[0, '#ffffff'], [0.6, '#fbfaff'], [1, '#f1edff']])
  c.fillRect(X, cardTop, CARD, cardBottom - cardTop)
  // A chakra engraved in the paper, like on a bank note.
  if (chakraInk) {
    c.globalAlpha = 0.17
    c.drawImage(chakraInk, X + CARD - 470, cardTop - 190, 800, 800)
    c.globalAlpha = 0.12
    c.drawImage(chakraInk, X - 300, cardBottom - 430, 640, 640)
    c.globalAlpha = 1
  }
  c.fillStyle = gradient(c, X, 0, X + CARD, 0, [[0, '#ff9933'], [0.33, '#ffc58a'], [0.5, '#ffffff'], [0.67, '#7fd49a'], [1, '#138808']])
  c.fillRect(X, cardTop, CARD, 9)
  c.restore()

  // Who to and who from, joined by a line.
  let y = cardTop + 62
  const FACE = [
    ['#3b6bf0', '#6d28d9'],
    ['#ffa23a', '#f2600c'],
  ]
  const centres = [y + 46, y + people[0].height + gap + 46]
  c.strokeStyle = '#c9c3ec'
  c.lineWidth = 4
  c.setLineDash([4, 14])
  c.beginPath()
  c.moveTo(IN + 46, centres[0] + 58)
  c.lineTo(IN + 46, centres[1] - 58)
  c.stroke()
  c.setLineDash([])
  people.forEach((p, i) => {
    c.fillStyle = gradient(c, IN, centres[i] - 46, IN + 92, centres[i] + 46, [[0, FACE[i][0]], [1, FACE[i][1]]])
    c.beginPath()
    c.arc(IN + 46, centres[i], 46, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fff'
    c.font = `700 34px ${HEAD}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(initials(p.name).slice(0, 2), IN + 46, centres[i] + 2)
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
    let line = y + 26
    c.fillStyle = '#5b6478'
    c.font = `600 27px ${SANS}`
    c.fillText(p.label, TEXT, line)
    c.fillStyle = '#0e1540'
    c.font = `700 42px ${SANS}`
    p.nameLines.forEach((l) => c.fillText(l, TEXT, (line += 50)))
    c.fillStyle = '#5b6478'
    c.font = `500 30px ${SANS}`
    p.smallLines.forEach((l) => c.fillText(l, TEXT, (line += 40)))
    y += p.height + gap
  })

  // The tear line between the two cut-outs.
  c.strokeStyle = '#cfc9ee'
  c.lineWidth = 3
  c.setLineDash([12, 12])
  c.beginPath()
  c.moveTo(X + NOTCH + 18, tear)
  c.lineTo(X + CARD - NOTCH - 18, tear)
  c.stroke()
  c.setLineDash([])

  const field = (label: string, lines: string[], x: number, top: number) => {
    c.fillStyle = '#5b6478'
    c.font = `600 27px ${SANS}`
    c.fillText(label, x, top + 22)
    c.fillStyle = '#0e1540'
    c.font = `700 34px ${SANS}`
    lines.forEach((l, i) => c.fillText(l, x, top + 68 + i * 46))
  }
  y = tear + 62
  field(r.when.label, whenLines, IN, y)
  field(r.reference.label, refLines, IN + INNER / 2 + 20, y)
  y += detailsHeight
  if (r.note) {
    field(r.note.label, noteLines, IN, y + 34)
    y += noteHeight
  }
  y += 34
  c.fillStyle = gradient(c, IN, 0, IN + INNER, 0, [[0, '#dcf7e6'], [1, '#effbf3']])
  c.beginPath()
  c.roundRect(IN - 16, y, INNER + 32, seal, 26)
  c.fill()
  shieldCheck(c, IN + 8, y + seal / 2 - 27, 54, '#0b7a3b')
  c.fillStyle = '#0a6a34'
  c.font = `700 30px ${SANS}`
  checkedLines.forEach((l, i) => c.fillText(l, IN + 82, y + 28 + 28 + i * 40))

  c.fillStyle = '#dfe5ff'
  centred(c, r.footer, H - 62, 700, 32, SANS)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
