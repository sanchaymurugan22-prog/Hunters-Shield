import { render, screen } from '@testing-library/react'
import { ShieldScoreGauge } from './ShieldScoreGauge'

describe('ShieldScoreGauge', () => {
  it.each([
    [8, 'Safe'],
    [46, 'Be careful'],
    [94, 'Likely scam'],
  ])('score %i reads as "%s"', (score, label) => {
    render(<ShieldScoreGauge score={score} />)
    expect(screen.getByRole('img', { name: `Shield Score ${score} out of 100: ${label}` })).toBeInTheDocument()
  })

  it('keeps the score between 0 and 100', () => {
    render(<ShieldScoreGauge score={150} />)
    expect(screen.getByRole('img', { name: /Shield Score 100 out of 100/ })).toBeInTheDocument()
  })
})
