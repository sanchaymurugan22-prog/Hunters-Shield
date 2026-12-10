import { SCREENS } from './screens'
import { SIDEBAR, TABS } from './navigation'

describe('screen map', () => {
  it('has a unique id and path for every screen', () => {
    expect(new Set(SCREENS.map((s) => s.id)).size).toBe(SCREENS.length)
    expect(new Set(SCREENS.map((s) => s.path)).size).toBe(SCREENS.length)
  })

  it('covers every phone (1–39, except the splash) and laptop (1–40) design', () => {
    const phone = SCREENS.flatMap((s) => (s.phone ? [s.phone] : [])).sort((a, b) => a - b)
    const laptop = SCREENS.flatMap((s) => (s.laptop ? [s.laptop] : [])).sort((a, b) => a - b)
    // Phone 01 is the splash: it is the app's loading screen, not a page.
    expect(phone).toEqual(Array.from({ length: 38 }, (_, i) => i + 2))
    expect(laptop).toEqual(Array.from({ length: 40 }, (_, i) => i + 1))
  })

  it('only links menus to screens that exist', () => {
    const paths = new Set(SCREENS.map((s) => s.path))
    const targets = [
      ...SIDEBAR.flatMap((g) => g.items),
      ...TABS.left,
      TABS.centre,
      ...TABS.right,
    ].map((i) => i.to)
    for (const to of targets) expect(paths).toContain(to)
  })
})
