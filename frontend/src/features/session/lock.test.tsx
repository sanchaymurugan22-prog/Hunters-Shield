import { act, fireEvent, screen } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { getAuthClient } from '../account/auth'
import { openAccount, resetLedger, saveProfile } from '../account/ledger'
import { checkPin, hasPin, savePinHash } from '../account/practice'
import { logOut, signedIn } from '../account/sync'
import { lockApp } from './lock'
import { resetSession, updateSession } from './session'

const press = (digits: string) => {
  for (const d of digits) fireEvent.click(screen.getByRole('button', { name: d }))
}
let uid = ''

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  lockApp()
  resetLedger()
  resetSession({ languageChosen: true })
  const user = await getAuthClient().signUp('Ravi Kumar', 'ravi@example.in', 'right-pass-1')
  uid = user.uid
  signedIn(user)
  await getAuthClient().refreshVerified()
  updateSession({ verified: true })
})

const finishSetup = async () => {
  await savePinHash(uid, '246810')
  await openAccount('SBI', '1234', 'ravi.1234@hshield')
  await saveProfile({ setupDone: true })
  updateSession({ setupDone: true })
}

describe('app lock', () => {
  it('asks for the app PIN every time the app is opened, and again after it locks', async () => {
    await finishSetup()
    renderApp('/')
    expect(await screen.findByRole('heading', { name: 'Welcome back, Ravi' })).toBeInTheDocument()
    press('111111')
    expect(await screen.findByText('Wrong PIN. 4 tries left.')).toBeInTheDocument()
    await act(() => new Promise((r) => setTimeout(r, 700)))
    press('246810')
    expect(await screen.findByRole('link', { name: /Scan & Pay/ })).toBeInTheDocument()
    act(() => lockApp())
    expect(await screen.findByRole('heading', { name: 'Welcome back, Ravi' })).toBeInTheDocument()
  })

  it('makes people wait after five wrong PINs', async () => {
    await finishSetup()
    renderApp('/')
    await screen.findByRole('heading', { name: 'Welcome back, Ravi' })
    for (let i = 0; i < 5; i++) {
      press('111111')
      await act(() => new Promise((r) => setTimeout(r, 900)))
    }
    expect(screen.getByText(/Too many wrong tries/)).toBeInTheDocument()
  }, 15000)

  it('keeps the setup screens behind the lock too, so nobody can change the PIN from there', async () => {
    await finishSetup()
    renderApp('/setup/pin')
    expect(await screen.findByRole('heading', { name: 'Welcome back, Ravi' })).toBeInTheDocument()
  })

  it('lets someone who forgot the PIN log in again and set a new one', async () => {
    await finishSetup()
    const router = renderApp('/')
    fireEvent.click(await screen.findByRole('button', { name: 'Forgot app PIN?' }))
    expect(await screen.findByText('Log in with your password. Then you can set a new app PIN.')).toBeInTheDocument()
    expect(hasPin(uid)).toBe(false)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ravi@example.in' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'right-pass-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Set your app PIN' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/setup/pin')
  })

  it('logs in again with the password, then the app PIN, without repeating the setup', async () => {
    await finishSetup()
    await logOut()
    renderApp('/login')
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'ravi@example.in' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'right-pass-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Welcome back, Ravi' })).toBeInTheDocument()
    press('246810')
    expect(await screen.findByRole('link', { name: /Scan & Pay/ })).toBeInTheDocument()
  })

  it('starts at the login screen after logging out', async () => {
    await finishSetup()
    await logOut()
    const router = renderApp('/')
    await screen.findByLabelText('Password')
    expect(router.state.location.pathname).toBe('/login')
  })

  it('never saves a PIN as it was typed', async () => {
    await savePinHash(uid, '246810', 'upi.main')
    expect(JSON.stringify(localStorage)).not.toContain('246810')
    expect(await checkPin(uid, '246810', 'upi.main')).toBe(true)
    expect(await checkPin(uid, '246810')).toBe(false)
  })
})

describe('setup', () => {
  it('sets a UPI PIN for the account, then offers another account before Home', async () => {
    await savePinHash(uid, '246810')
    await openAccount('SBI', '1234', 'ravi.1234@hshield')
    renderApp('/setup/upi-pin?account=main')
    fireEvent.click(await screen.findByRole('heading', { name: 'Welcome back, Ravi' }))
    press('246810')
    await screen.findByRole('heading', { name: 'Set a UPI PIN' })
    press('135790')
    await screen.findByRole('heading', { name: 'Enter the same PIN again' })
    press('135790')
    fireEvent.click(screen.getByRole('button', { name: 'Save UPI PIN' }))
    expect(await screen.findByText('State Bank of India ••1234')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add another account' })).toHaveAttribute('href', '/setup/link-bank')
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('link', { name: /Scan & Pay/ })).toBeInTheDocument()
  })
})
