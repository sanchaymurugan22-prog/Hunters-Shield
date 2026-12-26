import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import '../../i18n'
import { GuardianPage } from './GuardianPage'
import { savePayment } from './draft'

const mic: { onresult: ((e: unknown) => void) | null; onend: (() => void) | null }[] = []

beforeEach(() => {
  mic.length = 0
  class Rec {
    onresult = null
    onend: (() => void) | null = null
    start() {
      mic.push(this)
    }
    stop() {
      this.onend?.()
    }
  }
  vi.stubGlobal('SpeechRecognition', Rec)
  savePayment({ upi: 'amma@oksbi', name: 'Amma', amount: 6000, check: 'big', result: { score: 10, level: 'green', reasons: [], good: [] } })
})
afterEach(() => vi.unstubAllGlobals())

const open = () =>
  render(
    <MemoryRouter>
      <GuardianPage />
    </MemoryRouter>,
  )
const tapMic = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Answer by voice' })))
const hearNothing = () => act(async () => mic.at(-1)?.onend?.())

it('asks for a spoken answer first, with typing one tap away', async () => {
  open()
  expect(screen.getByText('Tap and speak your answer')).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: "Can't speak? Type here" })))
  expect(screen.getByRole('textbox', { name: 'Type your answer' })).toHaveFocus()
})

it('opens typing by itself when it could not hear the person twice', async () => {
  open()
  await tapMic()
  await hearNothing()
  expect(screen.getByText("I didn't hear you. Tap and speak again.")).toBeInTheDocument()
  await tapMic()
  await hearNothing()
  expect(screen.getByRole('textbox', { name: 'Type your answer' })).toBeInTheDocument()
})
