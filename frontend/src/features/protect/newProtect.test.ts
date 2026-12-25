import knowledge from '../../../public/models/knowledge.json'
import serverKnowledge from '../../../../backend/app/rag/knowledge.json'
import questions from '../../../../backend/tests/data/rag_questions.json'
import { checkInput, hideSecrets } from '../../lib/guardrails'
import { scorePayment } from '../pay/score'
import { analyze, withModel } from './analyze'
import { buildIndex, searchPassages } from './knowledge'
import { rememberScam, scamSeenRecently } from './scanStore'

it('uses the same official pages as the server', () => {
  expect(knowledge).toEqual(serverKnowledge)
})

it('finds the right official page on the phone, in 8 languages', () => {
  const index = buildIndex(knowledge.passages)
  const asked = questions.filter((q) => q.expect)
  const found = asked.filter((q) => searchPassages(index, q.question).slice(0, 3).some((p) => p.id === q.expect))
  expect(found.length / asked.length).toBeGreaterThanOrEqual(0.95)
  for (const q of questions.filter((x) => !x.expect)) expect(searchPassages(index, q.question), q.question).toEqual([])
})

it('lets the message model raise a warning but not call a message a scam on its own', () => {
  const plain = analyze('message', 'Hello, how are you')
  expect(withModel(plain, { probability: 0.99, words: [] }).verdict).toBe('suspicious')
  const trick = analyze('message', 'Share your OTP')
  expect(withModel(trick, { probability: 0.97, words: ['otp'] }).verdict).toBe('scam')
  expect(withModel(plain, { probability: 0.02, words: [] }).verdict).toBe('safe')
})

it('hides codes people type by mistake and answers distress first', () => {
  expect(hideSecrets('my OTP is 482913')).toBe('my OTP is ••••')
  expect(checkInput('my OTP is 482913')).toBe('secret')
  expect(checkInput('என் OTP கேட்கிறார்கள்')).toBeNull()
  expect(checkInput('मैं आत्महत्या')).toBe('distress')
})

it('asks a question above the limit set in Smart Limits, except for trusted people', () => {
  const at = new Date('2026-12-10T10:00:00+05:30')
  const pay = (upi: string, checkAbove?: number) => scorePayment({ upi, amount: 6000, at, checkAbove })
  expect(pay('new.person@ybl').level).toBe('green')
  expect(pay('new.person@ybl', 5000).level).toBe('amber')
  expect(pay('new.person@ybl', 5000).reasons.map((r) => r.key)).toContain('overYourLimit')
  expect(pay('ravi.kumar@okhdfc', 5000).level).toBe('green')
})

it('remembers a scam message for half an hour', () => {
  const now = new Date()
  rememberScam(now.getTime() - 10 * 60_000)
  expect(scamSeenRecently(now)).toBe(true)
  rememberScam(now.getTime() - 40 * 60_000)
  expect(scamSeenRecently(now)).toBe(false)
  localStorage.clear()
})
