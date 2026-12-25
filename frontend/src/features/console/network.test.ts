import { findGangs, layout, placeLabels, SAMPLE_LINKS, SAMPLE_NODES } from './network'

it('joins identifiers used together into gangs and finds the one to stop first', () => {
  const gangs = findGangs(SAMPLE_NODES, SAMPLE_LINKS)
  expect(gangs.map((g) => g.nodes.length)).toEqual([7, 4, 3])
  expect(gangs[0].centre.id).toBe('+91 90xxx x2741')
  expect(gangs[1].centre.id).toBe('sbi-kyc-verify.in')
  expect(gangs[1].splits).toBe(3)
})

it('ignores single identifiers and links to unknown ones', () => {
  expect(findGangs([{ id: 'a', type: 'upi', reports: 1 }], [{ a: 'a', b: 'ghost' }, { a: 'a', b: 'a' }])).toEqual([])
})

it('keeps every dot inside the picture, in the same place each time', () => {
  const [gang] = findGangs(SAMPLE_NODES, SAMPLE_LINKS)
  const placed = layout(gang, 480, 300)
  for (const p of placed) {
    expect(p.x).toBeGreaterThanOrEqual(0)
    expect(p.x).toBeLessThanOrEqual(480)
    expect(p.y).toBeGreaterThanOrEqual(0)
    expect(p.y).toBeLessThanOrEqual(300)
  }
  expect(layout(gang, 480, 300)).toEqual(placed)
})

it('never prints one name over another', () => {
  for (const gang of findGangs(SAMPLE_NODES, SAMPLE_LINKS)) {
    const boxes = placeLabels(layout(gang, 640, 360), gang.links, 640, 360).map((l) => {
      const len = l.id.length * 8.4
      const x0 = l.anchor === 'start' ? l.x : l.anchor === 'end' ? l.x - len : l.x - len / 2
      return { x0, x1: x0 + len, y0: l.y - 14, y1: l.y + 4 }
    })
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0).toBe(false)))
  }
})
