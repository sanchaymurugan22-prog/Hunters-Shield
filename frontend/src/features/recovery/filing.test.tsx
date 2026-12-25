import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import * as agents from '../../lib/agents'
import type { Payment } from '../../lib/sample'
import { recordPayment, resetLedger } from '../account/ledger'
import { resetSession } from '../session/session'
import { resetSettings } from '../settings/settings'
import { caseId, mailLink, TEST_ADDRESS, waitingCase } from './filing'

const stop = (over: Partial<Payment> = {}) =>
  recordPayment({ name: 'RBI safe', upi: 'rbi.safe@ybl', amount: 42000, status: 'stopped', label: 'guardianStopped', reasons: [], at: new Date().toISOString(), ...over })

beforeEach(async () => {
  sessionStorage.clear()
  localStorage.clear()
  resetLedger()
  resetSettings()
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
  renderApp('/')
  await screen.findAllByText(/Meena/)
})
afterEach(() => vi.restoreAllMocks())

describe('filing a complaint', () => {
  it('fills the email, and the demo can only write to an address that reaches nobody', () => {
    const link = new URL(mailLink(TEST_ADDRESS, 'Cyber fraud: a@ybl', 'Line 1\nLine 2 & more'))
    expect(link.pathname).toBe('test@example.com')
    expect(link.searchParams.get('subject')).toBe('Cyber fraud: a@ybl')
    expect(link.searchParams.get('body')).toBe('Line 1\nLine 2 & more')
  })

  it('locks the test address in the demo', async () => {
    await stop()
    cleanup()
    renderApp('/recovery/complaint')
    const box = await screen.findByLabelText('Email address')
    expect(box).toHaveValue(TEST_ADDRESS)
    expect(box).toHaveAttribute('readonly')
  })

  it('lets the AI improve the draft by itself, but never over the person’s own words', async () => {
    let answer: (v: { text: string; by: 'ai' }) => void = () => {}
    vi.spyOn(agents, 'writeComplaintAi').mockImplementation(() => new Promise((r) => (answer = r)))
    await stop()
    cleanup()
    renderApp('/recovery/complaint')
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('What happened'), { target: { value: 'My own words.' } })
    answer({ text: 'AI words.', by: 'ai' })
    await waitFor(() => expect(screen.getByRole('button', { name: /Write it again/ })).toBeEnabled())
    expect(screen.getByLabelText('What happened')).toHaveValue('My own words.')
  })

  it('shows the waiting complaint on Home until its number is saved', async () => {
    await stop()
    cleanup()
    renderApp('/')
    fireEvent.click(await screen.findByRole('link', { name: 'Open' }))
    fireEvent.change(await screen.findByLabelText('Complaint number'), { target: { value: ' 3310 1260 0456 ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save number' }))
    expect(await screen.findByText('3310 1260 0456')).toBeInTheDocument()
    expect(screen.getByText('Filed')).toBeInTheDocument()
    cleanup()
    renderApp('/')
    await screen.findByRole('link', { name: /Scan & Pay/ })
    expect(screen.queryByText('Your complaint is ready')).not.toBeInTheDocument()
  })

  it('only waits for scams the app stopped in the last two days', () => {
    const now = Date.now()
    const p = (over: Partial<Payment>): Payment => ({ id: 'x', name: 'a', upi: 'a@ybl', amount: 1, status: 'stopped', label: 'guardianStopped', at: new Date(now - 3600_000).toISOString(), ...over })
    expect(waitingCase([p({})], () => undefined, now)?.id).toBe('x')
    expect(waitingCase([p({ at: new Date(now - 3 * 86_400_000).toISOString() })], () => undefined, now)).toBeNull()
    expect(waitingCase([p({ status: 'safe' })], () => undefined, now)).toBeNull()
    const one = p({})
    expect(waitingCase([one], (id) => (id === caseId({ start: one.at, upi: one.upi }) ? { at: '', later: true } : undefined), now)).toBeNull()
  })

  it('writes a complaint for a scammer the person reported, with no payment in it', async () => {
    cleanup()
    renderApp('/report-scam?upi=fake.job@ybl')
    fireEvent.click(await screen.findByRole('radio', { name: /job/i }))
    fireEvent.change(screen.getByLabelText(/What happened/), { target: { value: 'They asked for a joining fee.' } })
    fireEvent.click(screen.getByRole('button', { name: /report/i }))
    fireEvent.click(await screen.findByRole('link', { name: 'See my complaint' }))
    expect(await screen.findByText(/I came across a scam that used fake\.job@ybl/)).toHaveTextContent('They asked for a joining fee')
    expect(screen.queryByText(/₹0/)).not.toBeInTheDocument()
  })
})
