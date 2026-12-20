import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import i18n from '../../i18n'
import { routes } from '../router'
import { resetSession } from '../../features/session/session'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => resetSession({ languageChosen: true, signedIn: true, setupDone: true }))

afterEach(async () => {
  await act(() => i18n.changeLanguage('en'))
})

describe('app frame', () => {
  it('opens a protection screen inside the app frame', async () => {
    renderAt('/scanner')
    expect(await screen.findByRole('heading', { level: 1, name: 'Scam Scanner' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Scam Scanner', current: 'page' })).toBeInTheDocument()
  })

  it('marks the current page in the laptop menu and the phone menu', async () => {
    renderAt('/history')
    await screen.findByRole('heading', { level: 1, name: 'History' })
    const menus = screen.getAllByRole('navigation', { name: 'Main menu' })
    expect(menus).toHaveLength(2)
    for (const menu of menus) {
      expect(within(menu).getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page')
    }
  })

  it('opens payment-flow screens without any menus', async () => {
    renderAt('/pay/guardian')
    expect(await screen.findByRole('heading', { level: 1, name: "Let's check this payment together" })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel and go home' })).toHaveAttribute('href', '/')
  })

  it('switches the menus to another language', async () => {
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Meena Raghavan' })
    const [laptopSwitcher] = screen.getAllByRole('combobox', { name: 'Language' })
    fireEvent.change(laptopSwitcher, { target: { value: 'ta' } })
    expect((await screen.findAllByRole('link', { name: 'வரலாறு' })).length).toBeGreaterThan(0)
    expect(document.documentElement.lang).toBe('ta')
  })

  it('sends people who are not signed in to the splash screen', async () => {
    resetSession()
    const router = renderAt('/history')
    await screen.findByRole('link', { name: /Tap to continue/ })
    expect(router.state.location.pathname).toBe('/start')
  })

  it('shows the not-found page for an unknown address', async () => {
    renderAt('/no-such-page')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
