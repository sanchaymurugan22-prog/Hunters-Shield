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

const guardianOut = z.object({ reply: z.string(), verdict: z.enum(['ask', 'safe', 'scam']), reason: z.string(), by: z.enum(['ai', 'rules']) })
export type GuardianTurn = { role: 'guardian' | 'person'; text: string }
export const guardianReply = (body: { amount: number; payee: string; score: number; reasons: string[]; conversation: GuardianTurn[]; language: string }) =>
  tryApi('/v1/guardian/reply', guardianOut, body)

const scanOut = z.object({
  verdict: z.enum(['scam', 'suspicious', 'safe']),
  confidence: z.number(),
  explanation: z.string().nullable(),
  what_to_do: z.array(z.string()),
  by: z.enum(['ai', 'rules']),
})
export const scanExplain = (body: { kind: string; text: string; local_verdict: 'scam' | 'suspicious' | 'safe'; language: string }) =>
  tryApi('/v1/scan/explain', scanOut, body)

const askOut = z.object({ answer: z.string().nullable(), source: z.string(), by: z.enum(['ai', 'rules']) })
export const askHunterAi = (question: string, language: string) => tryApi('/v1/ask', askOut, { question, language })

const complaintOut = z.object({ text: z.string(), by: z.enum(['ai', 'rules']) })
export const writeComplaintAi = (body: { kind: string; when: string; amount: number; caller: string; upi: string; stopped: boolean; notes: string; language: string }) =>
  tryApi('/v1/complaint', complaintOut, body, 12000)

const anchorOut = z.object({ merkle_root: z.string(), transaction_hash: z.string(), network: z.string(), explorer_url: z.string().nullable() })
export type Anchor = z.infer<typeof anchorOut>
export const anchorEvidence = (hashes: string[]) => tryApi('/v1/evidence/anchor', anchorOut, { hashes }, 20000)
