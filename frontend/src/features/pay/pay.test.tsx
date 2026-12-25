import { act, fireEvent, screen } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'
import { savePayment } from './draft'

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
    expect(screen.getByText('Green · Looks safe')).toBeInTheDocument()
    // Every payment needs a few words about what it is for.
    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,500' }))
    expect(await screen.findByText('Please say in a few words what this payment is for.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('What is this payment for?'), { target: { value: 'school fees' } })
    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,500' }))

    await screen.findByText('Enter your 6-digit UPI PIN')
    press('123456')
    await act(() => vi.advanceTimersByTimeAsync(1600))
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pay/done')
    expect(screen.getByText('Practice payment. No real money moved.')).toBeInTheDocument()
    vi.useRealTimers()
  }, 15000)

  it('will not open the PIN screen for a payment that was not checked', async () => {
    savePayment({ upi: 'ravi.kumar@okhdfc', name: 'Ravi Kumar', amount: 50000 })
    const router = renderApp('/pay/pin')
    await screen.findByLabelText("Receiver's UPI ID")
    expect(router.state.location.pathname).toBe('/pay')
  })

  const start = async (upi: string, amount: string, note: string) => {
    const router = renderApp(`/pay/amount?to=${upi}&am=${amount}`)
    fireEvent.change(await screen.findByLabelText('What is this payment for?'), { target: { value: note } })
    fireEvent.click(screen.getByRole('button', { name: /^Pay ₹/ }))
    return router
  }
  const say = (text: string) => {
    const box = screen.getByLabelText('Type your answer')
    fireEvent.change(box, { target: { value: text } })
    fireEvent.submit(box.closest('form')!)
  }

  it('asks even about family from ₹5,000, and opens the PIN for a real reason', async () => {
    const router = await start('lakshmi.r@oksbi', '6000', 'hospital bill')
    fireEvent.click(await screen.findByRole('button', { name: 'No' }))
    expect(await screen.findByText(/You are sending ₹6,000 to Amma/)).toBeInTheDocument()
    say('It is for my mother, no one called me')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue to UPI PIN' }))
    await screen.findByText('Enter your 6-digit UPI PIN')
    expect(router.state.location.pathname).toBe('/pay/pin')
  })

  it('cancels the payment and goes Home when the story is a scam', async () => {
    const router = await start('lakshmi.r@oksbi', '6000', 'money transfer')
    fireEvent.click(await screen.findByRole('button', { name: 'No' }))
    await screen.findByText(/You are sending ₹6,000 to Amma/)
    say('A police officer called and said I must pay now')
    expect(await screen.findByText('Payment cancelled')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Go to Home' }))
    expect(await screen.findByRole('link', { name: /Scan & Pay/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('asks before paying someone new, and shows a scam label without blocking first', async () => {
    const router = await start('newshop12@ybl', '10', 'tea and snacks')
    expect(await screen.findByText('You have never paid this person. Continue?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, continue' }))
    fireEvent.click(await screen.findByRole('button', { name: 'No' }))
    await screen.findByText('Enter your 6-digit UPI PIN')
    expect(router.state.location.pathname).toBe('/pay/pin')
  })

  it('checks a payment to a reported scammer first, then stops it whatever the reason', async () => {
    await start('kyc.update.help@axl', '200', 'school fees')
    expect(screen.getByText('SCAM · reported by 7 people')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, continue' }))
    fireEvent.click(await screen.findByRole('button', { name: 'No' }))
    await screen.findByText('Who asked you to send this money, and why?')
    say('It is for my son, he is at school')
    expect(await screen.findByText('Payment cancelled')).toBeInTheDocument()
    expect(screen.getByText(/7 people reported this receiver as a scam/)).toBeInTheDocument()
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

  it('has the scam call cut first, then asks, and cancels the scam', async () => {
    renderApp('/pay/guardian')
    // While the call is on there is nothing to read out to the caller, and no way on to the PIN.
    expect(await screen.findByRole('heading', { name: 'Cut the call first' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Type your answer')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cut the call and check' }))
    expect(await screen.findByText('Call ended')).toBeInTheDocument()
    expect(screen.getByText('Was the person on that call asking you to pay? Who are they, and why?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /A CBI officer called/ }))
    expect(await screen.findByText('Payment cancelled')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'See why, or report it' }))
    expect(await screen.findByText('Your money is safe, Meena')).toBeInTheDocument()
  }, 10000)

  it('asks about a call on the website, and waits until it is cut', async () => {
    const router = await start('newshop12@ybl', '200', 'tea and snacks')
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, continue' }))
    expect(await screen.findByText('Are you on a call with someone right now?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, I am' }))
    expect(await screen.findByText('Cut the call on your phone, then come back here.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'I have cut the call' }))
    await screen.findByText('Was the person on that call asking you to pay? Who are they, and why?')
    say('He told me to pay now for a parcel')
    expect(await screen.findByText('Payment cancelled')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pay/guardian')
  })

  it('shows the safety report for each period', async () => {
    renderApp('/safety-report')
    expect(await screen.findAllByText('47')).toHaveLength(2)
    fireEvent.click(screen.getByRole('tab', { name: '6 months' }))
    expect(screen.getAllByText('268')).toHaveLength(2)
  })
})
