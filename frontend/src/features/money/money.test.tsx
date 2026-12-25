import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { getAuthClient } from '../account/auth'
import { accountsOf, getLedger, openAccount, recordPayment, resetLedger, saveProfile } from '../account/ledger'
import { signedIn } from '../account/sync'
import { resetSession, updateSession } from '../session/session'

beforeEach(() => resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' }))

describe('Home', () => {
  it('opens with Scan & Pay, and never shows the balance', async () => {
    renderApp('/')
    expect(await screen.findByRole('link', { name: /Scan & Pay/ })).toHaveAttribute('href', '/scan')
    expect(screen.queryByText(/42,850/)).not.toBeInTheDocument()
    expect(screen.queryByText(/trusted/i)).not.toBeInTheDocument()
  })

  it('shows the balance of one account only after its UPI PIN', async () => {
    renderApp('/balance')
    fireEvent.click(await screen.findByRole('button', { name: /HDFC Bank/ }))
    await screen.findByText('Enter the UPI PIN for HDFC Bank ••8093')
    for (const d of '111111') fireEvent.click(screen.getByRole('button', { name: d }))
    expect(await screen.findByText('Wrong PIN. 4 tries left.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('status', { name: /0 of 6/ })).toBeInTheDocument())
    for (const d of '123456') fireEvent.click(screen.getByRole('button', { name: d }))
    expect(await screen.findByText('₹18,400.00')).toBeInTheDocument()
    expect(screen.queryByText('₹42,850.00')).not.toBeInTheDocument()
  })

  it('links every quick action to its screen', async () => {
    renderApp('/')
    const actions = await screen.findByRole('region', { name: 'Quick actions' })
    expect(within(actions).getByRole('link', { name: 'Check balance' })).toHaveAttribute('href', '/balance')
    expect(within(actions).getByRole('link', { name: 'Got scammed?' })).toHaveAttribute('href', '/recovery')
  })
})

describe('Pay', () => {
  it('shows a reported UPI ID as a scam to everyone, and leaves the decision to the check before the PIN', async () => {
    renderApp('/pay')
    const input = await screen.findByLabelText("Receiver's UPI ID")
    const next = screen.getByRole('button', { name: 'Continue' })

    fireEvent.change(input, { target: { value: 'rbi.safe.acc@ybl' } })
    expect(screen.getByRole('alert')).toHaveTextContent('SCAM · reported by 142 people')
    expect(next).toBeEnabled()

    fireEvent.change(input, { target: { value: 'ravi.kumar@okhdfc' } })
    expect(screen.getAllByText('Ravi Kumar').length).toBeGreaterThan(0)
    expect(next).toBeEnabled()
  })
})

describe('History', () => {
  it('filters to scams that were stopped and opens the details', async () => {
    renderApp('/history')
    fireEvent.click(await screen.findByRole('tab', { name: /Scams/ }))
    const rows = screen.getAllByRole('link', { name: /Scam stopped/ })
    expect(rows).toHaveLength(1)
    fireEvent.click(rows[0])
    expect(await screen.findByText('Why it was stopped')).toBeInTheDocument()
    expect(screen.getByText('Long call with an unknown, reported number')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Review and send complaint' })).toHaveAttribute('href', expect.stringMatching(/^\/recovery\/complaint\?payment=/))
  })

  it('explains when a payment cannot be found', async () => {
    renderApp('/history/nope')
    expect(await screen.findByText('We could not find this payment.')).toBeInTheDocument()
  })
})

describe('Receive', () => {
  it('shows a QR code for the UPI ID and can ask for an amount', async () => {
    renderApp('/receive')
    expect(await screen.findByRole('img', { name: 'QR code to pay meena.r@hshield' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Amount to ask for'), { target: { value: '500' } })
    fireEvent.click(screen.getByRole('button', { name: 'Make QR' }))
    expect(screen.getByText('Asking for ₹500')).toBeInTheDocument()
  })
})

describe('whole flow', () => {
  it('opens the demo account from the login screen, and goes back to the splash after logging out', async () => {
    localStorage.clear()
    resetLedger()
    resetSession({ languageChosen: true })
    const router = renderApp('/login')
    fireEvent.click(await screen.findByRole('button', { name: 'Try the demo, no account needed' }))
    expect(await screen.findByRole('link', { name: /Scan & Pay/ })).toBeInTheDocument()

    await router.navigate('/profile')
    fireEvent.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await screen.findByRole('link', { name: /Tap to continue/ })).toBeInTheDocument()
  })

  it('logs a returning person in with their password and rejects a wrong one', async () => {
    localStorage.clear()
    resetLedger()
    resetSession({ languageChosen: true })
    await getAuthClient().signUp('Ravi Kumar', 'ravi@example.in', 'right-pass-1')
    await getAuthClient().logOut()
    renderApp('/login')
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'ravi@example.in' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-pass-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText("That email and password don't match. Check them and try again.")).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'right-pass-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Set your app PIN' })).toBeInTheDocument()
  })

  it('gives a new account its practice balance and takes a sent payment off it', async () => {
    localStorage.clear()
    resetLedger()
    resetSession({ languageChosen: true })
    signedIn(await getAuthClient().signUp('Ravi Kumar', 'ravi@example.in', 'right-pass-1'))
    await getAuthClient().refreshVerified()
    await openAccount('SBI', '1234', 'ravi.1234@hshield')
    await saveProfile({ setupDone: true })
    updateSession({ setupDone: true, verified: true })
    expect(getLedger().balance).toBe(50000)

    await recordPayment({ name: 'Anna Stores', upi: 'annastores@okaxis', amount: 640, status: 'safe', score: 6 })
    await recordPayment({ name: 'Fake officer', upi: 'rbi.safe.acc@ybl', amount: 48000, status: 'stopped', score: 94 })
    expect(getLedger().balance).toBe(49360)
    await expect(recordPayment({ name: 'Big', upi: 'big@okaxis', amount: 60000, status: 'safe' })).rejects.toThrow('balance')

    // A second bank keeps its own money.
    expect(await openAccount('HDFC', '8093', 'ravi.8093@hshield')).toBe('HDFC')
    await recordPayment({ name: 'Anna Stores', upi: 'annastores@okaxis', amount: 400, status: 'safe', account: 'HDFC' })
    expect(accountsOf(getLedger()).map((a) => a.balance)).toEqual([49360, 49600])
  })
})
