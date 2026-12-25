/**
 * The scam network: joins reported UPI IDs, phone numbers and links that were used together, to show which ones
 * belong to one gang and which one to act on first. Plain graph maths, so every answer can be explained.
 */
export interface NetNode {
  id: string
  type: 'upi' | 'phone' | 'link' | 'app' | 'qr'
  reports: number
}
export interface NetLink {
  a: string
  b: string
}
export interface Gang {
  id: number
  nodes: NetNode[]
  links: NetLink[]
  reports: number
  /** The identifier that joins the most others: stopping it hurts the gang most. */
  centre: NetNode
  /** Pieces the gang falls into when the centre is stopped. */
  splits: number
}

function groups(ids: string[], links: NetLink[]): string[][] {
  const parent = new Map(ids.map((i) => [i, i]))
  const find = (i: string): string => {
    let r = i
    while (parent.get(r) !== r) r = parent.get(r)!
    parent.set(i, r)
    return r
  }
  for (const { a, b } of links) if (parent.has(a) && parent.has(b)) parent.set(find(a), find(b))
  const out = new Map<string, string[]>()
  for (const i of ids) out.set(find(i), [...(out.get(find(i)) ?? []), i])
  return [...out.values()]
}

/** Gangs of two or more, biggest number of reports first. */
export function findGangs(nodes: NetNode[], links: NetLink[]): Gang[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const good = links.filter((l) => l.a !== l.b && byId.has(l.a) && byId.has(l.b))
  return groups([...byId.keys()], good)
    .filter((g) => g.length > 1)
    .map((ids) => {
      const members = ids.map((i) => byId.get(i)!)
      const mine = good.filter((l) => ids.includes(l.a))
      const joins = (id: string) => new Set(mine.flatMap((l) => (l.a === id ? [l.b] : l.b === id ? [l.a] : []))).size
      const centre = [...members].sort((x, y) => joins(y.id) - joins(x.id) || y.reports - x.reports || x.id.localeCompare(y.id))[0]
      const rest = ids.filter((i) => i !== centre.id)
      return { id: 0, nodes: members, links: mine, reports: members.reduce((s, n) => s + n.reports, 0), centre, splits: groups(rest, mine).length }
    })
    .sort((a, b) => b.reports - a.reports)
    .map((g, i) => ({ ...g, id: i + 1 }))
}

export interface Placed extends NetNode {
  x: number
  y: number
}

/** Places a gang on a w × h canvas: linked ones pull together, all push apart. Same input, same picture. */
export function layout(gang: Gang, w: number, h: number): Placed[] {
  const n = gang.nodes.length
  const p = gang.nodes.map((node, i) => {
    const a = (i / n) * Math.PI * 2
    const r = node.id === gang.centre.id ? 0 : 1
    return { ...node, x: Math.cos(a) * r * 60, y: Math.sin(a) * r * 60 }
  })
  const at = new Map(p.map((q) => [q.id, q]))
  for (let step = 0; step < 220; step++) {
    const move = new Map(p.map((q) => [q.id, { x: -q.x * 0.02, y: -q.y * 0.02 }]))
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = p[i].x - p[j].x || 0.1
        const dy = p[i].y - p[j].y || 0.1
        const f = 900 / Math.max(dx * dx + dy * dy, 60)
        move.get(p[i].id)!.x += dx * f * 0.1
        move.get(p[i].id)!.y += dy * f * 0.1
        move.get(p[j].id)!.x -= dx * f * 0.1
        move.get(p[j].id)!.y -= dy * f * 0.1
      }
    for (const { a, b } of gang.links) {
      const [m, q] = [at.get(a)!, at.get(b)!]
      const dx = q.x - m.x
      const dy = q.y - m.y
      const d = Math.hypot(dx, dy) || 1
      const f = ((d - 55) / d) * 0.08
      move.get(a)!.x += dx * f
      move.get(a)!.y += dy * f
      move.get(b)!.x -= dx * f
      move.get(b)!.y -= dy * f
    }
    for (const q of p) {
      q.x += move.get(q.id)!.x
      q.y += move.get(q.id)!.y
    }
  }
  const pad = 30
  const xs = p.map((q) => q.x)
  const ys = p.map((q) => q.y)
  const span = (v: number[]) => Math.max(...v) - Math.min(...v) || 1
  // Stretched to use the whole width, but never squashed into a line.
  const kx = (w - pad * 6) / span(xs)
  const ky = Math.min((h - pad * 2.6) / span(ys), kx * 1.6)
  const ox = (w - span(xs) * kx) / 2 - Math.min(...xs) * kx
  const oy = (h - span(ys) * ky) / 2 - Math.min(...ys) * ky
  return p.map((q) => ({ ...q, x: q.x * kx + ox, y: q.y * ky + oy }))
}

export const radius = (n: NetNode) => 9 + Math.min(13, Math.sqrt(n.reports))

export interface Label {
  id: string
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
}

/** Puts each name below, above, right or left of its dot: whichever covers the fewest dots, lines and names. */
export function placeLabels(dots: Placed[], links: NetLink[], w: number, h: number, size = 14): Label[] {
  const at = new Map(dots.map((d) => [d.id, d]))
  const taken: { x0: number; y0: number; x1: number; y1: number }[] = []
  return [...dots]
    .sort((a, b) => b.reports - a.reports)
    .map((d) => {
      const r = radius(d) + 8
      const len = d.id.length * size * 0.6
      const options: Label[] = [
        { id: d.id, x: d.x, y: d.y + r + size, anchor: 'middle' },
        { id: d.id, x: d.x, y: d.y - r - 3, anchor: 'middle' },
        { id: d.id, x: d.x + r, y: d.y + size * 0.35, anchor: 'start' },
        { id: d.id, x: d.x - r, y: d.y + size * 0.35, anchor: 'end' },
      ]
      const box = (o: Label) => {
        const x0 = o.anchor === 'start' ? o.x : o.anchor === 'end' ? o.x - len : o.x - len / 2
        return { x0, y0: o.y - size, x1: x0 + len, y1: o.y + 4 }
      }
      const cost = (o: Label) => {
        const b = box(o)
        const inside = (x: number, y: number, m = 0) => x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m
        let c = b.x0 < 4 || b.x1 > w - 4 || b.y0 < 4 || b.y1 > h - 4 ? 100 : 0
        for (const q of dots) if (q.id !== d.id && inside(q.x, q.y, radius(q))) c += 20
        for (const t of taken) if (b.x0 < t.x1 && b.x1 > t.x0 && b.y0 < t.y1 && b.y1 > t.y0) c += 30
        for (const l of links) {
          const [m, n] = [at.get(l.a)!, at.get(l.b)!]
          for (let s = 0; s <= 20; s++) if (inside(m.x + ((n.x - m.x) * s) / 20, m.y + ((n.y - m.y) * s) / 20)) c += 1
        }
        return c
      }
      const best = options.reduce((a, b) => (cost(b) < cost(a) ? b : a))
      taken.push(box(best))
      return best
    })
}

/** Practice data, shown until real reports are linked. */
export const SAMPLE_NODES: NetNode[] = [
  { id: 'rbi.safe.acc@ybl', type: 'upi', reports: 142 },
  { id: '+91 90xxx x2741', type: 'phone', reports: 96 },
  { id: '+91 88xxx x4129', type: 'phone', reports: 31 },
  { id: 'rbi-safe-account.com', type: 'link', reports: 58 },
  { id: 'cbi.verify@paytm', type: 'upi', reports: 44 },
  { id: 'court.fee@axl', type: 'upi', reports: 27 },
  { id: '+91 70xxx x9032', type: 'phone', reports: 19 },
  { id: 'sbi-kyc-verify.in', type: 'link', reports: 98 },
  { id: '+91 70xxx x1180', type: 'phone', reports: 76 },
  { id: 'kyc.update@ibl', type: 'upi', reports: 37 },
  { id: 'yono-update.apk', type: 'app', reports: 22 },
  { id: 'Earn daily Telegram', type: 'app', reports: 41 },
  { id: 'task.pay@ybl', type: 'upi', reports: 33 },
  { id: 'vip.stock@okaxis', type: 'upi', reports: 12 },
]
export const SAMPLE_LINKS: NetLink[] = [
  ['rbi.safe.acc@ybl', '+91 90xxx x2741'], ['rbi.safe.acc@ybl', '+91 88xxx x4129'], ['rbi.safe.acc@ybl', 'rbi-safe-account.com'],
  ['cbi.verify@paytm', '+91 90xxx x2741'], ['court.fee@axl', '+91 90xxx x2741'], ['court.fee@axl', '+91 70xxx x9032'], ['+91 90xxx x2741', 'rbi-safe-account.com'],
  ['sbi-kyc-verify.in', '+91 70xxx x1180'], ['kyc.update@ibl', 'sbi-kyc-verify.in'], ['yono-update.apk', 'sbi-kyc-verify.in'],
  ['Earn daily Telegram', 'task.pay@ybl'], ['vip.stock@okaxis', 'Earn daily Telegram'],
].map(([a, b]) => ({ a, b }))
