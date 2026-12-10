import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import i18n from '../../i18n'
import { routes } from '../router'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

afterEach(async () => {
  await act(() => i18n.changeLanguage('en'))
})

describe('app frame', () => {
  it('shows a placeholder for a screen that is not built yet, with its build step', async () => {
    renderAt('/history')
    expect(await screen.findByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument()
    expect(screen.getByText('Coming in step 6')).toBeInTheDocument()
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
    renderAt('/pay/amount')
    expect(await screen.findByRole('heading', { level: 1, name: 'Enter amount' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel and go home' })).toHaveAttribute('href', '/')
  })

  it('switches the menus to another language', async () => {
    renderAt('/')
    await screen.findByRole('heading', { level: 1, name: 'Home' })
    const [laptopSwitcher] = screen.getAllByRole('combobox', { name: 'Language' })
    fireEvent.change(laptopSwitcher, { target: { value: 'ta' } })
    expect((await screen.findAllByRole('link', { name: 'வரலாறு' })).length).toBeGreaterThan(0)
    expect(document.documentElement.lang).toBe('ta')
  })

  it('shows the not-found page for an unknown address', async () => {
    renderAt('/no-such-page')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})
