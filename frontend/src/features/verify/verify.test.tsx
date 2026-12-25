import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderApp } from '../../test/renderApp'
import { fingerprint } from '../recovery/seal'
import { checkLink, readCheckLink } from './certificate'

const hex = (c: string) => '0x' + c.repeat(64)

it('packs and unpacks a check link, and refuses a broken one', () => {
  const cert = { hash: hex('a'), sealed_with: [hex('a'), hex('b')], transaction_hash: hex('c') }
  const link = checkLink(cert, 'https://x.app')
  expect(link).toMatch(/^https:\/\/x\.app\/verify-seal#/)
  expect(readCheckLink(link.split('#')[1])).toEqual(cert)
  expect(readCheckLink('#nonsense')).toBeNull()
  expect(readCheckLink(btoa(JSON.stringify(['0x1', hex('c'), hex('a')])))).toBeNull()
})

it('tells a changed file from the sealed one, without an account', async () => {
  const sealed = new TextEncoder().encode('call log')
  const hash = await fingerprint(sealed.buffer)
  renderApp(new URL(checkLink({ hash, sealed_with: [hash], transaction_hash: hex('c') }, 'https://x.app')).href.replace('https://x.app', ''))
  const input = await screen.findByTestId('verify-file')
  fireEvent.change(input, { target: { files: [new File(['call log!'], 'log.txt')] } })
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('This is not the sealed file'))
})
