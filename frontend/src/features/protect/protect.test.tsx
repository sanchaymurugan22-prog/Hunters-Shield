import { fireEvent, screen } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'

beforeEach(() => {
  sessionStorage.clear()
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
})

describe('protection screens', () => {
  it('checks the sample message and shows it is a fake KYC scam', async () => {
    const router = renderApp('/scanner')
    fireEvent.click(await screen.findByRole('button', { name: 'Check now' }))
    expect(await screen.findByRole('heading', { name: 'This is a scam' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/scanner/result')
    expect(screen.getByText(/Fake KYC update/)).toBeInTheDocument()
    expect(screen.getByText('Rushes you.')).toBeInTheDocument()
    expect(screen.getByText('sbi-kyc-verify.in')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Report and block sender' })).toHaveAttribute('href', '/report-scam?link=sbi-kyc-verify.in')
  })

  it('says a real website is safe', async () => {
    renderApp('/scanner')
    fireEvent.click(await screen.findByRole('tab', { name: 'Link' }))
    fireEvent.change(screen.getByLabelText('Paste the link'), { target: { value: 'https://www.amazon.in/orders' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check now' }))
    expect(await screen.findByRole('heading', { name: 'This looks safe' })).toBeInTheDocument()
  })

  it('answers a question with its source', async () => {
    renderApp('/ask')
    expect(await screen.findByText(/This is a common OLX scam/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Ask Hunter anything…'), { target: { value: 'A caller asked me to install AnyDesk' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('Don\'t install it — cut the call.')).toBeInTheDocument()
    expect(screen.getByText('Source: CERT-In advisory')).toBeInTheDocument()
  })

  it('plays today\'s scam or safe challenge', async () => {
    renderApp('/school')
    expect(await screen.findByText('Today\'s challenge · 3 of 5')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Scam' }))
    expect(screen.getByText('Right!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Today\'s challenge · 4 of 5')).toBeInTheDocument()
  })

  it('needs a value and a kind before sending a report', async () => {
    renderApp('/report-scam?upi=rbi.safe.acc@ybl')
    expect(await screen.findByDisplayValue('rbi.safe.acc@ybl')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))
    expect(screen.getByText('Choose the kind of scam.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Fake police or CBI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Send report' }))
    expect(await screen.findByText('Thank you — report sent')).toBeInTheDocument()
  })
})
