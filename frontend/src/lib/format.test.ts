import { dayLabel, partOfDay, rupees, signedRupees, timeOf } from './format'

describe('formatting', () => {
  it('writes rupees the Indian way', () => {
    expect(rupees(42850, { paise: true })).toBe('₹42,850.00')
    expect(rupees(1234567)).toBe('₹12,34,567')
    expect(signedRupees(2000, 'out')).toBe('−₹2,000')
    expect(signedRupees(5000, 'in')).toBe('+₹5,000')
  })

  it('names days relative to today, in India time', () => {
    const now = new Date('2026-12-10T20:00:00+05:30')
    expect(dayLabel('2026-12-10T11:42:00+05:30', 'en', now)).toBe('Today')
    expect(dayLabel('2026-12-09T18:05:00+05:30', 'en', now)).toBe('Yesterday')
    expect(dayLabel('2026-12-08T09:30:00+05:30', 'en', now)).toBe('8 December')
    expect(timeOf('2026-12-09T23:40:00+05:30', 'en')).toBe('23:40')
  })

  it('greets by India time', () => {
    expect(partOfDay(new Date('2026-12-10T08:00:00+05:30'))).toBe('morning')
    expect(partOfDay(new Date('2026-12-10T14:00:00+05:30'))).toBe('afternoon')
    expect(partOfDay(new Date('2026-12-10T21:00:00+05:30'))).toBe('evening')
  })
})

describe('paise', () => {
  it('are never rounded away', () => {
    expect(rupees(500)).toBe('₹500')
    expect(rupees(10.5)).toBe('₹10.50')
    expect(rupees(99999.5)).toBe('₹99,999.50')
  })
})
