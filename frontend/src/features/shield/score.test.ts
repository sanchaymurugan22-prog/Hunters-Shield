import { describe, expect, it } from 'vitest'
import { LEVEL_ACTION, levelFromScore } from './score'

describe('levelFromScore', () => {
  it.each([
    [0, 'green'],
    [8, 'green'],
    [39, 'green'],
    [40, 'amber'],
    [46, 'amber'],
    [69, 'amber'],
    [70, 'red'],
    [94, 'red'],
    [100, 'red'],
  ] as const)('score %i is %s', (score, level) => {
    expect(levelFromScore(score)).toBe(level)
  })

  it('clamps out-of-range scores', () => {
    expect(levelFromScore(-5)).toBe('green')
    expect(levelFromScore(140)).toBe('red')
  })

  it('rejects non-numbers', () => {
    expect(() => levelFromScore(Number.NaN)).toThrow(RangeError)
  })

  it('maps each level to an action', () => {
    expect(LEVEL_ACTION).toEqual({ green: 'allow', amber: 'ask', red: 'hold' })
  })
})
