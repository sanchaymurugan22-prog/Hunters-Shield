import messageJson from '../../../public/models/message-model.json'
import shieldJson from '../../../public/models/shield-model.json'
import unusualJson from '../../../public/models/unusual-model.json'
import messageCases from './cases/message-cases.json'
import unusualCases from './cases/unusual-cases.json'
import { prepareMessageModel, readMessage, type MessageModel } from './message'
import { setUnusualForTests, unusualness, type UnusualModel } from './unusual'

afterEach(() => setUnusualForTests(null))

it('reads messages exactly as the trained model does', () => {
  const model = prepareMessageModel(messageJson as MessageModel)
  for (const c of messageCases) expect(readMessage(model, c.text).probability, c.text).toBeCloseTo(c.p, 3)
})

it('tells scams from everyday messages and points at the words', () => {
  const model = prepareMessageModel(messageJson as MessageModel)
  const scam = readMessage(model, 'Your electricity will be cut tonight. Call officer 98765 43210 immediately')
  expect(scam.probability).toBeGreaterThan(0.8)
  expect(scam.words.length).toBeGreaterThan(0)
  expect(readMessage(model, 'Amma, I will be late today. Please have dinner').probability).toBeLessThan(0.3)
})

it('scores unusual payments as the trained detector does', () => {
  setUnusualForTests(unusualJson as UnusualModel)
  for (const c of unusualCases) expect(Math.abs(unusualness(c.x, shieldJson.features)! - c.pct)).toBeLessThanOrEqual(1)
})
