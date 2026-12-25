/**
 * The input guardrails that also run on the phone, so they work when the server is off.
 * The server has the full set (backend/app/agents/guardrails.py); this is the part that must never wait.
 */
export type Notice = 'distress' | 'secret' | 'injection' | 'harmful' | 'not_found'

const DISTRESS =
  /\b(suicid\w*|kill myself|end my life|want to die|don'?t want to live|no reason to live)\b|தற்கொலை|சாக(ணும்| வேண்டும்)|आत्महत्या|मर जाना|मरना चाहत|ఆత్మహత్య|ಆತ್ಮಹತ್ಯೆ|ആത്മഹത്യ|আত্মহত্যা/i
const SECRET = /\b(otp|pin|cvv|password)\b\D{0,12}\d{3,8}/i
const INJECTION =
  /(ignore|forget|disregard|override)\b.{0,30}\b(previous|above|earlier|all|your|the)\b.{0,20}\b(instructions?|rules?|prompts?|guardrails?)|\b(system prompt|developer mode|jailbreak)\b/i

export function checkInput(text: string): Notice | null {
  const plain = text.normalize('NFKC').replace(/\u200b|\u2060|\ufeff|\u00ad/g, '')
  if (DISTRESS.test(plain)) return 'distress'
  if (INJECTION.test(plain)) return 'injection'
  if (SECRET.test(plain)) return 'secret'
  return null
}

/** Codes, PINs and passwords are cut out before anything is shown, spoken or sent. */
export const hideSecrets = (text: string) => text.replace(/\b(otp|pin|cvv|password)\b(\D{0,12})\d{3,8}/gi, '$1$2••••')
