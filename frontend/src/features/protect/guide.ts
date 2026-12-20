/**
 * Ask Hunter's built-in safety guide. Each topic has words that point to it and an answer
 * (in the translation files, under ask.answer.<id>) with its official source.
 * From step 17, Gemini answers with these same official sources behind it.
 */
export interface GuideTopic {
  id: string
  words: RegExp
  source: 'npci' | 'rbi' | 'certin' | 'cybercrime' | 'hunter'
  /** Open a screen as the next step. */
  action?: { to: string; label: string }
}

export const GUIDE: GuideTopic[] = [
  { id: 'qrReceive', words: /\b(scan|qr)\b.*\b(receive|get|credit)|receive.*\bqr\b|olx|buyer/i, source: 'npci' },
  { id: 'shareUpi', words: /share.*upi|upi id.*(share|give)|my upi id/i, source: 'hunter', action: { to: '/receive', label: 'receive' } },
  { id: 'scamNumber', words: /(number|caller|phone).*(scam|fraud|real|genuine)|is this number/i, source: 'cybercrime', action: { to: '/scanner', label: 'scanner' } },
  { id: 'paidMistake', words: /paid by mistake|wrong (person|upi|account)|sent.*wrong|mistake/i, source: 'npci' },
  { id: 'digitalArrest', words: /digital arrest|cbi|police.*(call|video)|arrest/i, source: 'certin', action: { to: '/school', label: 'school' } },
  { id: 'refund', words: /refund|collect request|money request|approve.*request/i, source: 'npci' },
  { id: 'customerCare', words: /customer care|helpline|support number/i, source: 'rbi' },
  { id: 'remoteApp', words: /anydesk|teamviewer|quick ?support|screen ?shar|remote/i, source: 'certin' },
  { id: 'job', words: /job|part[- ]?time|task|like videos|work from home|earn/i, source: 'cybercrime' },
  { id: 'lost', words: /lost money|scammed|cheated|fraud happened|got scammed/i, source: 'cybercrime', action: { to: '/recovery', label: 'recovery' } },
  { id: 'otp', words: /\botp\b|\bpin\b|cvv/i, source: 'rbi' },
]

export function findTopic(question: string): GuideTopic | null {
  return GUIDE.find((g) => g.words.test(question)) ?? null
}

export const SUGGESTIONS = ['shareUpi', 'scamNumber', 'paidMistake', 'digitalArrest'] as const
export const POPULAR = ['refund', 'customerCare', 'remoteApp', 'job'] as const
