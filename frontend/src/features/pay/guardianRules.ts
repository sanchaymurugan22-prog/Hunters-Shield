/**
 * Hunter Guardian's own rules, used when the AI agent can't be reached (offline, backend asleep).
 * The same rules run on the backend (backend/app/agents/service.py), so the answer is the same either way.
 */
export type GuardianVerdict = 'ask' | 'safe' | 'scam'

/** Words that only come up when a scammer is behind the payment. */
const STRONG = new RegExp(
  [
    'police', '\\bcbi\\b', 'customs', '\\bcourt\\b', 'arrest', 'officer', '\\brbi\\b', 'narcotic', '\\bkyc\\b', '\\bprize', 'lottery', 'work from home',
    '\\botp\\b', 'anydesk', 'teamviewer', 'quicksupport', 'screen ?shar', 'customer care', "(don'?t|do not|not to) tell", 'keep (it|this) (a )?secret', 'safe account',
    'போலீஸ்', 'காவல்', 'அதிகாரி', 'கைது', 'पुलिस', 'अरेस्ट', 'गिरफ्तार', 'अधिकारी', 'పోలీస్', 'అరెస్ట్', 'ಪೊಲೀಸ್', 'ಬಂಧನ', 'പോലീസ്', 'അറസ്റ്റ്', 'পুলিশ', 'গ্রেপ্তার', 'पोलीस', 'अटक',
  ].join('|'),
  'i',
)
/** Signs of being pushed. A family reason next to them means one more question, not a stop. */
const PRESSURE = /told me to|asked me to|said i must|on (the )?(phone|call|video)|urgent|immediately|blocked|suspend|parcel|refund|\bwon\b|investment|trading|crypto|\btasks?\b|\bjobs?\b|helpline/i

const EVERYDAY = new RegExp(
  '\\b(son|daughter|mother|father|mom|mum|dad|amma|appa|wife|husband|brother|sister|uncle|aunt|cousin|friend|shop|grocer(y|ies)|rent|school|college|tuition|fees?|bill|recharge|milk|vegetables|food|lunch|dinner|medicines?|doctor|hospital|landlord|salary|gift|wedding|ticket|trip)\\b|' +
    [
      'மகன்', 'மகள்', 'அம்மா', 'அப்பா', 'கடை', 'வாடகை', 'பள்ளி', 'மருந்து', 'நண்ப', 'बेटा', 'बेटी', 'माँ', 'मां', 'पापा', 'दुकान', 'किराया', 'दवा', 'स्कूल', 'फीस', 'दोस्त', 'अम्मा', 'అమ్మ', 'నాన్న', 'అద్దె', 'స్కూల్', 'మందులు', 'స్నేహిత',
      'ಅಮ್ಮ', 'ಅಪ್ಪ', 'ಬಾಡಿಗೆ', 'ಶಾಲೆ', 'ಔಷಧ', 'ಸ್ನೇಹಿತ', 'അമ്മ', 'അച്ഛൻ', 'വാടക', 'സ്കൂൾ', 'മരുന്ന്', 'സുഹൃത്ത്', 'মা ', 'বাবা', 'ভাড়া', 'স্কুল', 'ওষুধ', 'বন্ধু', 'आई', 'बाबा', 'भाडे', 'शाळा', 'औषध', 'मित्र',
    ].join('|'),
  'i',
)

/** "No one called me" must not count as a call: what is denied is taken out before looking for pressure. */
const DENIED = /\b(no ?one|nobody|no|not|never|without|didn'?t|did not|hasn'?t|isn'?t)\b[^.,;!?]*/gi

export const isEveryday = (text: string) => EVERYDAY.test(text)
export const isScamStory = (text: string) => STRONG.test(text.replace(/\b(no ?one|nobody|no)\b[^.,;!?]*/gi, ' ')) || (PRESSURE.test(text.replace(DENIED, ' ')) && !EVERYDAY.test(text))

export function guardianRules(answers: string[], score: number): GuardianVerdict {
  const said = answers.join('. ')
  if (isScamStory(said)) return 'scam'
  if (PRESSURE.test(said.replace(DENIED, ' ')) && answers.length < 3) return 'ask'
  if (EVERYDAY.test(said) && score < 85) return answers.length >= 2 ? 'safe' : 'ask'
  return 'ask'
}
