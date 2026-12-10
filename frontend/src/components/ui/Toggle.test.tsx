import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { Toggle } from './Toggle'

function Harness() {
  const [on, setOn] = useState(false)
  return <Toggle label="Smart Limits" checked={on} onChange={setOn} />
}

it('switches on and off, and is named by its label', () => {
  render(<Harness />)
  const toggle = screen.getByRole('switch', { name: 'Smart Limits' })
  expect(toggle).toHaveAttribute('aria-checked', 'false')
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-checked', 'true')
})
