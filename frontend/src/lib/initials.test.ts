import { initials } from './initials'

describe('initials', () => {
  it.each([
    ['Anna Stores', 'AS'],
    ['Amma', 'A'],
    ['  meena   raghavan ', 'MR'],
    ['', '?'],
    ['மீனா ராகவன்', 'மர'],
  ])('%s → %s', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})
