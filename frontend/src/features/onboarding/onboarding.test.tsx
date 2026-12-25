import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import i18n from '../../i18n'
import { renderApp } from '../../test/renderApp'
import { getAuthClient } from '../account/auth'
import { resetLedger } from '../account/ledger'
import { signedIn } from '../account/sync'
import { resetSession } from '../session/session'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetSession()
  resetLedger()
})
afterEach(async () => {
  await act(() => i18n.changeLanguage('en'))
})

const press = (digits: string) => {
  for (const d of digits) fireEvent.click(screen.getByRole('button', { name: d }))
}

describe('getting started', () => {
  it('goes from the splash screen to choosing a language', async () => {
    const router = renderApp('/start')
    fireEvent.click(await screen.findByRole('link', { name: /Tap to continue/ }))
    await screen.findByRole('heading', { name: 'Choose your language' })
    expect(router.state.location.pathname).toBe('/language')
  })

  it('switches the whole app when a language is picked', async () => {
    renderApp('/language')
    fireEvent.click(await screen.findByRole('radio', { name: /தமிழ்/ }))
    await waitFor(() => expect(screen.getByRole('radio', { name: /தமிழ்/ })).toHaveAttribute('aria-checked', 'true'))
    expect(i18n.resolvedLanguage).toBe('ta')
    expect(await screen.findByText('உங்கள் மொழியைத் தேர்ந்தெடுங்கள்')).toBeInTheDocument()
  })

  it('explains what is wrong on the sign-up form, then creates the account and asks to confirm the email', async () => {
    const router = renderApp('/signup')
    fireEvent.click(await screen.findByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a 10-digit Indian mobile number.')).toBeInTheDocument()
    expect(screen.getByText('Please agree to continue.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Meena Raghavan' } })
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '98765 44417' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'meena@example.in' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'safe-pass-123' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('meena@example.in')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/verify')
  })

  it('will not let the same email sign up twice', async () => {
    await getAuthClient().signUp('Meena', 'meena@example.in', 'safe-pass-123')
    renderApp('/signup')
    fireEvent.change(await screen.findByLabelText('Full name'), { target: { value: 'Meena Raghavan' } })
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '98765 44417' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'meena@example.in' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'safe-pass-123' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('An account with this email already exists. Log in instead.')).toBeInTheDocument()
  })

  it('confirms the email, then moves on to setup', async () => {
    signedIn(await getAuthClient().signUp('Meena', 'meena@example.in', 'safe-pass-123'))
    const router = renderApp('/verify')
    expect(await screen.findByRole('heading', { name: 'Confirm your email' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm my email' }))
    await screen.findByRole('heading', { name: 'Set your app PIN' })
    expect(router.state.location.pathname).toBe('/setup/pin')
  })

  it('asks for the app PIN twice and starts again if they do not match', async () => {
    renderApp('/setup/pin')
    await screen.findByRole('heading', { name: 'Set your app PIN' })
    press('123456')
    await screen.findByRole('heading', { name: 'Enter the same PIN again' })
    press('654321')
    expect(await screen.findByText('The two PINs did not match. Please set it again.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Set your app PIN' })).toBeInTheDocument()

    press('123456')
    await screen.findByRole('heading', { name: 'Enter the same PIN again' })
    press('123456')
    expect(screen.getByRole('button', { name: 'Save app PIN' })).toBeEnabled()
  })

  it('finds the account once a bank is chosen', async () => {
    renderApp('/setup/link-bank')
    const link = await screen.findByRole('button', { name: 'Link account' })
    expect(link).toBeDisabled()
    fireEvent.change(screen.getByPlaceholderText('Search your bank'), { target: { value: 'canara' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Canara Bank' }))
    expect(await screen.findByText('Account found', {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Link CANARA ••\d{4}$/ })).toBeEnabled()
  })

  it('checks the login form', async () => {
    renderApp('/login')
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'meena' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
  })
})
