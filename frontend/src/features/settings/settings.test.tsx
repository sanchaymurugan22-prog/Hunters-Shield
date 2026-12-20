import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'
import { getSettings, resetSettings } from './settings'

beforeEach(() => {
  sessionStorage.clear()
  resetSettings()
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
})

describe('profile, settings and consoles', () => {
  it('shows the profile with stats and links', async () => {
    renderApp('/profile')
    expect(await screen.findByRole('heading', { level: 1, name: 'Meena Raghavan' })).toBeInTheDocument()
    expect(screen.getByText('Protected for 214 days')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Smart limits/ })).toHaveAttribute('href', '/settings/limits')
  })

  it('keeps a changed setting', async () => {
    renderApp('/settings')
    const auto = await screen.findByRole('switch', { name: /Send complaints by itself/ })
    expect(auto).not.toBeChecked()
    fireEvent.click(auto)
    expect(getSettings().autoComplaint).toBe(true)
    fireEvent.click(screen.getByRole('tab', { name: 'More' }))
    expect(getSettings().askLevel).toBe('more')
  })

  it('saves smart limits', async () => {
    renderApp('/settings/limits')
    const slider = await screen.findByLabelText('Check payments above')
    fireEvent.change(slider, { target: { value: '5' } })
    fireEvent.change(screen.getByLabelText('Add a name or UPI ID'), { target: { value: 'Priya' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(getSettings().checkAbove).toBe(10000)
    expect(getSettings().trusted).toContain('Priya')
  })

  it('asks before deleting everything', async () => {
    const router = renderApp('/settings/privacy')
    fireEvent.click(await screen.findByRole('button', { name: 'Delete my account and data' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Keep my account' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete my account and data' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }))
    await waitFor(() => expect(router.state.location.pathname).not.toBe('/settings/privacy'))
    expect(localStorage.getItem('hs.session')).toBeNull()
  })

  it('plays the digital arrest scene into Hunter Guardian', async () => {
    const router = renderApp('/demo')
    fireEvent.click(await screen.findByRole('button', { name: 'Play Fake CBI "digital arrest" call' }))
    await screen.findByRole('heading', { name: "Let's check this payment together" })
    expect(router.state.location.pathname).toBe('/pay/guardian')
  })

  it('freezes the mule accounts in the Bank Control Room', async () => {
    renderApp('/bank')
    fireEvent.click(await screen.findByRole('button', { name: 'Freeze all 7 accounts' }))
    expect(screen.getByRole('status')).toHaveTextContent('All 7 accounts frozen')
  })
})
