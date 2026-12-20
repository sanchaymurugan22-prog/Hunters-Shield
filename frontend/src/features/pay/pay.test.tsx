import { act, fireEvent, screen } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'

beforeEach(() => {
  sessionStorage.clear()
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
})

const press = (digits: string) => {
  for (const d of digits) fireEvent.click(screen.getByRole('button', { name: d }))
}

describe('payment flow', () => {
  it('goes from amount to PIN to the receipt for a safe payment', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const router = renderApp('/pay/amount?to=ravi.kumar@okhdfc')
    await screen.findByText('Ravi Kumar')
    press('1500')
    expect(screen.getByText('Green · Safe to pay')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,500' }))

    await screen.findByText('Enter your 6-digit UPI PIN')
    press('123456')
    await act(() => vi.advanceTimersByTimeAsync(1600))
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pay/done')
    vi.useRealTimers()
  })

  it('warns about a fake QR sticker', async () => {
    renderApp('/pay/qr-check?pa=rahul.traders@okaxis&pn=Anna%20Stores')
    expect(await screen.findByText('This QR code may not belong to Anna Stores')).toBeInTheDocument()
    expect(screen.getByText('The QR pays "Rahul Traders", not Anna Stores')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: "Don't pay" })).toHaveAttribute('href', '/')
  })

  it('verifies a real shop QR', async () => {
    renderApp('/pay/qr-check?pa=annastores@ybl&pn=Anna%20Stores')
    expect(await screen.findByText('This QR belongs to Anna Stores')).toBeInTheDocument()
  })

  it('lets Hunter Guardian question the caller, then cancels the scam', async () => {
    renderApp('/pay/guardian')
    fireEvent.click(await screen.findByRole('button', { name: /A CBI officer called/ }))
    expect(await screen.findByText('Caller hung up after 4 seconds.', {}, { timeout: 5000 })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cut the call and cancel payment' }))
    expect(await screen.findByText('Your money is safe, Meena')).toBeInTheDocument()
  }, 10000)

  it('shows the safety report for each period', async () => {
    renderApp('/safety-report')
    expect(await screen.findAllByText('47')).toHaveLength(2)
    fireEvent.click(screen.getByRole('tab', { name: '6 months' }))
    expect(screen.getAllByText('268')).toHaveLength(2)
  })
})
