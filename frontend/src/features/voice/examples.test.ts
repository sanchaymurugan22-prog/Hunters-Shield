import { CONTACTS } from '../../lib/sample'
import { understand } from './intents'

/** The example buttons in every language must do what they say. */
const locales = import.meta.glob<{ voice: { example: Record<'pay' | 'scam' | 'lost' | 'ask', string> } }>('../../i18n/locales/*.json', { eager: true, import: 'default' })

it.each(Object.entries(locales))('understands its own examples in %s', (_file, words) => {
  const { pay, scam, lost, ask } = words.voice.example
  expect(understand(pay, CONTACTS), pay).toMatchObject({ kind: 'pay', to: { name: 'Amma' }, amount: 500 })
  expect(understand(scam, CONTACTS), scam).toEqual({ kind: 'open', screen: 'scanner' })
  expect(understand(lost, CONTACTS), lost).toEqual({ kind: 'open', screen: 'lost' })
  expect(understand(ask, CONTACTS), ask).toMatchObject({ kind: 'question' })
})
