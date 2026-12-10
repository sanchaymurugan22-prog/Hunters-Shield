import { act, fireEvent, screen } from '@testing-library/react'
import i18n from '../../i18n'
import { renderApp } from '../../test/renderApp'

beforeEach(() => sessionStorage.clear())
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
    expect(screen.getByRole('radio', { name: /தமிழ்/ })).toHaveAttribute('aria-checked', 'true')
    expect(i18n.resolvedLanguage).toBe('ta')
  })

  it('explains what is wrong on the sign-up form, then sends the code to the right email', async () => {
    const router = renderApp('/signup')
    fireEvent.click(await screen.findByRole('button', { name: 'Send verification code' }))
    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Enter a 10-digit Indian mobile number.')).toBeInTheDocument()
    expect(screen.getByText('Please agree to continue.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Meena Raghavan' } })
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '98765 44417' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'meena@example.in' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'safe-pass-123' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }))

    expect(await screen.findByText('meena@example.in')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/verify')
  })

  it('only lets people verify once all 6 digits are in, and accepts a pasted code', async () => {
    renderApp('/verify')
    const verify = await screen.findByRole('button', { name: 'Verify' })
    expect(verify).toBeDisabled()
    fireEvent.paste(screen.getByLabelText('Verification code digit 1'), { clipboardData: { getData: () => '482 913' } })
    expect(verify).toBeEnabled()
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
    expect(screen.getByRole('button', { name: 'Finish setup' })).toBeEnabled()
  })

  it('finds the account once a bank is chosen', async () => {
    renderApp('/setup/link-bank')
    const link = await screen.findByRole('button', { name: 'Link account' })
    expect(link).toBeDisabled()
    fireEvent.change(screen.getByPlaceholderText('Search your bank'), { target: { value: 'canara' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Canara Bank' }))
    expect(await screen.findByText('Account found', {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Link CANARA ••4417' })).toBeEnabled()
  })

  it('checks the login form', async () => {
    renderApp('/login')
    fireEvent.change(await screen.findByLabelText('Email or mobile number'), { target: { value: 'meena' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText('Enter your email or 10-digit mobile number.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
  })
})
