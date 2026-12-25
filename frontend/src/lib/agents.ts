import { z } from 'zod'
import { apiRequest } from './api'

/**
 * Calls to the AI agents on the backend. Every call has a short time limit and returns null on any
 * problem (offline, backend asleep, AI quota), so the app always falls back to its own rules
 * and the person is never left waiting.
 */
async function tryApi<T>(path: string, schema: z.ZodType<T>, body: unknown, ms = 9000): Promise<T | null> {
  if (import.meta.env.MODE === 'test') return null
  try {
    return await apiRequest(path, schema, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(ms) })
  } catch {
    return null
  }
}

/** The free backend sleeps when idle; a ping when the app opens wakes it before it is needed. */
export function wakeBackend() {
  if (import.meta.env.MODE === 'test') return
  void apiRequest('/health', z.unknown(), { signal: AbortSignal.timeout(60000) }).catch(() => {})
}

const notice = z.enum(['distress', 'secret', 'injection', 'harmful', 'not_found']).nullish()
/** One thing the agent looked up before it answered. */
const step = z.object({ tool: z.string(), value: z.number().nullish(), detail: z.string().nullish() })
export type AgentStep = z.infer<typeof step>
const guardianOut = z.object({
  reply: z.string(),
  verdict: z.enum(['ask', 'safe', 'scam']),
  reason: z.string(),
  by: z.enum(['ai', 'rules']),
  steps: z.array(step).default([]),
  notice,
})
export type GuardianTurn = { role: 'guardian' | 'person'; text: string }
export const guardianReply = (body: { amount: number; payee: string; score: number; reasons: string[]; conversation: GuardianTurn[]; language: string; reports?: number; times_paid?: number; usual_amount?: number; unusual?: number }, ms = 14000) =>
  tryApi('/v1/guardian/reply', guardianOut, body, ms)

const scanOut = z.object({
  verdict: z.enum(['scam', 'suspicious', 'safe']),
  confidence: z.number(),
  explanation: z.string().nullable(),
  what_to_do: z.array(z.string()),
  by: z.enum(['ai', 'rules']),
})
export const scanExplain = (body: { kind: string; text: string; local_verdict: 'scam' | 'suspicious' | 'safe'; language: string }) =>
  tryApi('/v1/scan/explain', scanOut, body)

const source = z.object({ number: z.number(), title: z.string(), publisher: z.string(), url: z.url({ protocol: /^https$/ }) })
export type Source = z.infer<typeof source>
const askOut = z.object({ answer: z.string().nullable(), sources: z.array(source).default([]), by: z.enum(['ai', 'guide', 'rules']), notice })
/** RAG: the answer is written only from official pages, which come back as `sources`. */
export const askHunterAi = (question: string, language: string) => tryApi('/v1/ask', askOut, { question, language }, 12000)

const guardrailOut = z.record(z.string(), z.number())
export async function guardrailCounts() {
  if (import.meta.env.MODE === 'test') return null
  return apiRequest('/v1/guardrails', guardrailOut, { signal: AbortSignal.timeout(8000) }).catch(() => null)
}

const complaintOut = z.object({ text: z.string(), by: z.enum(['ai', 'rules']) })
export const writeComplaintAi = (body: { kind: string; when: string; amount: number; caller: string; upi: string; stopped: boolean; notes: string; language: string }) =>
  tryApi('/v1/complaint', complaintOut, body, 12000)

const verifyOut = z.object({ result: z.enum(['genuine', 'changed', 'not_found']), network: z.string().nullish(), sealed_at: z.string().nullish(), explorer_url: z.string().nullish() })
export const verifySeal = (body: { hash: string; sealed_with: string[]; transaction_hash: string }) => tryApi('/v1/evidence/verify', verifyOut, body, 25000)

const anchorOut = z.object({ merkle_root: z.string(), transaction_hash: z.string(), network: z.string(), explorer_url: z.string().nullable() })
export type Anchor = z.infer<typeof anchorOut>
export const anchorEvidence = (hashes: string[]) => tryApi('/v1/evidence/anchor', anchorOut, { hashes }, 20000)
