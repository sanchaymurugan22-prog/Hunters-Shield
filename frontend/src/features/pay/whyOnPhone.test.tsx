import { fireEvent, screen, within } from '@testing-library/react'
import modelJson from '../../../public/models/shield-model.json'
import { renderApp } from '../../test/renderApp'
import { resetSession } from '../session/session'
import { setModelForTests, type ShieldModel } from '../shield/ml'

beforeEach(() => {
  setModelForTests(modelJson as unknown as ShieldModel)
  resetSession({ languageChosen: true, signedIn: true, setupDone: true, name: 'Meena Raghavan' })
})
afterEach(() => setModelForTests(null))

it('shows the reasons in full on a phone, and opens the whole explanation on the payment screen', async () => {
  renderApp('/pay/amount?to=9566662100@nyes&am=2000')
  expect(await screen.findByText('You have never paid this receiver before')).toBeInTheDocument()
  expect(screen.getByText('A round amount, common in scams')).toBeInTheDocument()
  const why = screen.getByRole('button', { name: 'Why this score?' })
  expect(why).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(why)
  const signals = screen.getByRole('list', { name: 'What the scam model looked at' })
  expect(within(signals).getAllByRole('listitem').length).toBeGreaterThan(2)
  // The website can't see calls, so it never claims that there is none.
  expect(within(signals).queryByText('On a call while paying')).not.toBeInTheDocument()
  fireEvent.click(why)
  expect(screen.queryByRole('list', { name: 'What the scam model looked at' })).not.toBeInTheDocument()
})
