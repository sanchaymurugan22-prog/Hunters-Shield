/**
 * Hunter Guardian's own rules, used when the AI agent can't be reached (offline, backend asleep).
 * The same rules run on the backend, so the answer is the same either way.
 */
export type GuardianVerdict = 'ask' | 'safe' | 'scam'

const SCAM = new RegExp(
  [
    'police', 'cbi', 'customs', 'court', 'arrest', 'officer', 'rbi', 'narcotic', 'parcel', 'kyc', 'refund', 'prize',
    'lottery', 'won', 'investment', 'trading', 'crypto', 'task', 'job', 'work from home', 'otp', 'screen', 'anydesk',
    'teamviewer', 'customer care', 'helpline', 'told me to', 'asked me to', 'said i must', 'on (the )?(phone|call|video)',
    "don'?t tell", 'secret', 'urgent', 'immediately', 'blocked', 'suspend',
    'போலீஸ்', 'காவல்', 'அதிகாரி', 'கைது', 'पुलिस', 'अरेस्ट', 'गिरफ्तार', 'अधिकारी', 'పోలీస్', 'ಪೊಲೀಸ್', 'പോലീസ്', 'পুলিশ', 'पोलीस',
  ].join('|'),
  'i',
)
const EVERYDAY = /\b(my )?(son|daughter|mother|father|amma|appa|wife|husband|brother|sister|friend|shop|grocery|rent|school fees|fees|bill|milk|vegetables|doctor|hospital|landlord|salary)\b|மகன்|மகள்|அம்மா|கடை|बेटा|बेटी|दुकान|किराया/i

export function guardianRules(answers: string[], score: number): GuardianVerdict {
  const said = answers.join(' ')
  if (SCAM.test(said)) return 'scam'
  if (EVERYDAY.test(said) && score < 85) return answers.length >= 2 ? 'safe' : 'ask'
  return 'ask'
}
