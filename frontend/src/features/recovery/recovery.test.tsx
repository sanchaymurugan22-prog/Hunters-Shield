import { cleanup, fireEvent, screen } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'
import { recordPayment, resetLedger } from '../account/ledger'
import { resetSettings } from '../settings/settings'
import { fingerprint } from './seal'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  resetLedger()
  resetSettings()
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
})

describe('family and recovery screens', () => {
  it('lets a family member stop a held payment', async () => {
    renderApp('/family/alert')
    expect(await screen.findByText('Your mother Meena was targeted by a scam')).toBeInTheDocument()
    expect(screen.getByText(/cancelled in 25:00/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stop payment' }))
    expect(screen.getByRole('status')).toHaveTextContent("Stopped. Amma's money stays in her account.")
  })

  it('shows Family Guardian rules that can be changed', async () => {
    renderApp('/family')
    const rule = await screen.findByRole('switch', { name: /Alert him for payments above ₹10,000/ })
    expect(rule).not.toBeChecked()
    fireEvent.click(rule)
    expect(rule).toBeChecked()
  })

  it('walks through recovery with a live timer and the 1930 call', async () => {
    renderApp('/recovery')
    expect(await screen.findByText('Lost money to a scam? Act in the first hour.')).toBeInTheDocument()
    expect(screen.getByText('0:12')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Call 1930' })).toHaveAttribute('href', 'tel:1930')
  })

  it('lets the complaint be edited before sending', async () => {
    renderApp('/recovery/complaint')
    expect(await screen.findByText(/I received a video call from \+91 90xxx x2741/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    const box = screen.getByLabelText('What happened')
    fireEvent.change(box, { target: { value: 'My own words.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByText('My own words.')).toBeInTheDocument()
  })

  it('makes the same fingerprint for the same file', async () => {
    const data = new TextEncoder().encode('hello').buffer
    expect(await fingerprint(data)).toBe('0x2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824')
  })

  it('filters notifications', async () => {
    renderApp('/notifications')
    expect(await screen.findByText('Scam stopped · ₹48,000 saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Family' }))
    expect(screen.queryByText('Scam stopped · ₹48,000 saved')).not.toBeInTheDocument()
    expect(screen.getByText("Amma's payment needs your OK")).toBeInTheDocument()
  })

  it('writes the complaint about the payment that was really stopped', async () => {
    renderApp('/')
    await screen.findAllByText(/Meena/)
    await recordPayment({ name: 'rbi.safe@ybl', upi: 'rbi.safe@ybl', amount: 42000, status: 'stopped', reasons: [], at: '2026-12-25T10:16:00.000Z' })
    cleanup()
    renderApp('/recovery/complaint')
    expect(await screen.findByText(/I was about to send ₹42,000 to rbi\.safe@ybl/)).toBeInTheDocument()
    expect(screen.queryByText(/48,000/)).not.toBeInTheDocument()
    expect(screen.queryByText(/rbi\.safe\.acc@ybl/)).not.toBeInTheDocument()
  })

  it('writes the complaint about the lost payment picked in Recovery', async () => {
    renderApp('/recovery/complaint?payment=olx')
    expect(await screen.findByText(/I sent ₹12,000 to olx\.buyer\.pay@okhdfc/)).toBeInTheDocument()
  })

  it('really pauses payments, and turns them back on', async () => {
    renderApp('/recovery')
    fireEvent.click(await screen.findByRole('button', { name: 'Pause payments' }))
    await expect(recordPayment({ name: 'Ravi', upi: 'ravi.kumar@okhdfc', amount: 100, status: 'safe' })).rejects.toThrow('paused')
    fireEvent.click(await screen.findByRole('button', { name: 'Turn payments back on' }))
    await expect(recordPayment({ name: 'Ravi', upi: 'ravi.kumar@okhdfc', amount: 100, status: 'safe' })).resolves.toBeTruthy()
  })
})
