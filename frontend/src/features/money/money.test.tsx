import { fireEvent, screen, within } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { getAuthClient } from '../account/auth'
import { getLedger, openAccount, recordPayment, resetLedger, saveProfile } from '../account/ledger'
import { signedIn } from '../account/sync'
import { resetSession, updateSession } from '../session/session'

beforeEach(() => resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' }))

describe('Home', () => {
  it('shows the balance and can hide it', async () => {
    renderApp('/')
    expect(await screen.findByText('₹42,850.00')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hide balance' }))
    expect(screen.queryByText('₹42,850.00')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show balance' })).toBeInTheDocument()
  })

  it('links every quick action to its screen', async () => {
    renderApp('/')
    const actions = await screen.findByRole('region', { name: 'Quick actions' })
    expect(within(actions).getByRole('link', { name: 'Scan QR' })).toHaveAttribute('href', '/scan')
    expect(within(actions).getByRole('link', { name: 'Got scammed?' })).toHaveAttribute('href', '/recovery')
  })
})

describe('Pay', () => {
  it('blocks a reported scam UPI ID and lets a trusted one through', async () => {
    renderApp('/pay')
    const input = await screen.findByLabelText("Receiver's UPI ID")
    const next = screen.getByRole('button', { name: 'Continue' })

    fireEvent.change(input, { target: { value: 'rbi.safe.acc@ybl' } })
    expect(screen.getByRole('alert')).toHaveTextContent('Reported as a scam')
    expect(next).toBeDisabled()

    fireEvent.change(input, { target: { value: 'ravi.kumar@okhdfc' } })
    expect(screen.getByText('Ravi Kumar')).toBeInTheDocument()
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
    expect(screen.getByRole('link', { name: 'Review and send complaint' })).toHaveAttribute('href', '/recovery/complaint')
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
    expect(await screen.findByText('₹42,850.00')).toBeInTheDocument()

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
    expect(await screen.findByRole('heading', { name: 'Help us learn what is normal for you' })).toBeInTheDocument()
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

    renderApp('/')
    expect(await screen.findByText('₹49,360.00')).toBeInTheDocument()
  })
})
