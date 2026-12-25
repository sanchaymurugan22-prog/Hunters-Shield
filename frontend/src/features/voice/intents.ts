import { checkInput, type Notice } from '../../lib/guardrails'

/** What Hunter Voice can do. There is deliberately no "approve", "enter PIN" or "send now". */
export type Intent =
  | { kind: 'pay'; to?: { name: string; upi: string }; said?: string; amount?: number }
  | { kind: 'open'; screen: Screen }
  | { kind: 'question'; text: string }
  | { kind: 'refused'; notice: Notice }

export type Screen = 'balance' | 'lost' | 'scanner' | 'history' | 'receive' | 'scan' | 'family' | 'report' | 'school' | 'evidence'

export interface Person {
  name: string
  upi: string
}

/** Names as the phone may write them when someone speaks an Indian language. */
const SPOKEN: Record<string, RegExp> = {
  amma: /\bamma\b|அம்மா|अम्मा|అమ్మ|ಅಮ್ಮ|അമ്മ|আম্মা/i,
  ravi: /\bravi\b|ரவி|रवि|రవి|ರವಿ|രവി|রবি/i,
  priya: /\bpriya\b|பிரியா|ப்ரியா|प्रिया|ప్రియ|ಪ್ರಿಯಾ|പ്രിയ|প্রিয়া/i,
  arjun: /\barjun\b|அர்ஜுன்|अर्जुन|అర్జున్|ಅರ್ಜುನ್|അർജുൻ|অর্জুন/i,
}

const PAY =
  /\b(pay|send|transfer|give|bhej\w*|de do|anuppu\w*|kudu\w*)\b|அனுப்ப|அனுப்பு|செலுத்து|கொடு|भेज|पैसे दो|दे दो|పంప|ఇవ్వ|ಕಳುಹಿಸ|ಕೊಡು|അയക്ക|അയയ്ക്ക|കൊടുക്ക|পাঠা|দাও|पाठव|द्या/i
/** "Should I pay him?", "he asked me to send" are questions, not orders to pay. */
const ASKING =
  /\?|\b(is|are|should|can|why|what|who|how|does|did|scam|fraud|safe|asked|asking|asks|told|says|said|caller|officer|police)\b|மோசடி|சொன்ன|கேட்கிற|ठगी|फ्रॉड|कहा|क्या|మోసం|ವಂಚನೆ|തട്ടിപ്പ്|প্রতারণা|फसवणूक/i

const SCREENS: [Screen, RegExp][] = [
  ['lost', /\b(lost (my )?money|got scammed|i was (scammed|cheated)|1930|money (is )?gone)\b|பணம் (போ|இழ)|ஏமாந்|ஏமாற்ற|पैसे (चले )?गए|ठगा|ठगी हो|డబ్బు పోయ|మోసపో|ಹಣ ಹೋ|ಮೋಸ ಹೋ|പണം പോയ|ചതിക്ക|টাকা চলে গে|ঠকে|पैसे गेले|फसवल/i],
  ['scanner', /\b(check|scan|is)\b.{0,20}\b(message|sms|link|screenshot|number)\b|(செய்தி|மெசேஜ்|லிங்க்).{0,20}(சரிபார்|மோசடி)|(मैसेज|लिंक|संदेश).{0,20}(जांच|चेक|ठगी|फ्रॉड)|మెసేజ్|ಸಂದೇಶ|സന്ദേശം|মেসেজ|(मेसेज|संदेश).{0,20}(तपास|फसव)/i],
  ['balance', /\bbalance\b|how much money|இருப்பு|பேலன்ஸ்|बैलेंस|शेष|బ్యాలెన్స్|ಬ್ಯಾಲೆನ್ಸ್|ബാലൻസ്|ব্যালেন্স|शिल्लक/i],
  ['receive', /\b(my qr|receive money|show (my )?(qr|code))\b|பணம் பெற|पैसे (लेने|प्राप्त)|డబ్బు తీసుకో|ಹಣ ಪಡೆ|പണം സ്വീകരി|টাকা নিতে|पैसे घ्या/i],
  ['scan', /\b(scan|open camera)\b|ஸ்கேன்|स्कैन|స్కాన్|ಸ್ಕ್ಯಾನ್|സ്കാൻ|স্ক্যান|स्कॅन/i],
  ['history', /\b(history|past payments|recent payments|last payment)\b|வரலாறு|पिछले|इतिहास|హిస్టరీ|చరిత్ర|ಇತಿಹಾಸ|ചരിത്രം|ইতিহাস|मागील/i],
  ['report', /\breport (a |this )?(scam\w*|number|fraud)\b|புகார்|शिकायत|ఫిర్యాదు|ದೂರು|പരാതി|অভিযোগ|तक्रार/i],
  ['family', /\bfamily\b|குடும்ப|परिवार|కుటుంబ|ಕುಟುಂಬ|കുടുംബ|পরিবার|कुटुंब/i],
  ['school', /\b(lesson|quiz|learn|scam school)\b|பாடம்|सीख|పాఠం|ಪಾಠ|പാഠം|শিখ|धडा/i],
  ['evidence', /\b(evidence|proof)\b|ஆதாரம்|सबूत|ఆధార|ಸಾಕ್ಷ್ಯ|തെളിവ്|প্রমাণ|पुरावा/i],
]

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, fifty: 50 }

/** "₹1,500", "two hundred", "5 thousand", Tamil or Hindi digits → a number. */
export function spokenAmount(text: string): number | undefined {
  // Each Indian script keeps its digits together, starting at a round code point.
  const plain = text
    .toLowerCase()
    .replace(/[\u0966-\u096f\u09e6-\u09ef\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g, (c) => String((c.charCodeAt(0) - 0x66) & 0x0f))
    .replace(/(\d),(?=\d)/g, '$1')
  const m = plain.match(/(\d+(?:\.\d{1,2})?)\s*(thousand|hundred|k\b|lakh|ஆயிரம்|हज़ार|हजार|सौ|వేలు|వేల|ಸಾವಿರ|ആയിരം|হাজার)?/)
  const word = plain.match(new RegExp(`\\b(${Object.keys(WORDS).join('|')})\\s+(hundred|thousand)\\b`))
  const base = m ? Number(m[1]) : word ? WORDS[word[1]] : undefined
  if (base === undefined) return undefined
  const unit = m ? m[2] : word![2]
  const times = !unit ? 1 : /hundred|सौ/.test(unit) ? 100 : /lakh/.test(unit) ? 100000 : 1000
  const amount = base * times
  return amount > 0 && amount <= 100000 ? amount : undefined
}

export function understand(said: string, people: readonly Person[]): Intent {
  const text = said.trim()
  // Guardrails first: danger, secrets and tricks are never treated as commands.
  const notice = checkInput(text)
  if (notice) return { kind: 'refused', notice }

  if (PAY.test(text) && !ASKING.test(text)) {
    const low = text.toLowerCase()
    const match = people.filter((p) => {
      const first = p.name.toLowerCase().split(' ')[0]
      return SPOKEN[first]?.test(text) || low.includes(p.name.toLowerCase()) || new RegExp(`\\b${first.replace(/[^a-z]/g, '')}\\b`).test(low)
    })
    // Two people could fit: ask on the Pay screen instead of guessing.
    return { kind: 'pay', to: match.length === 1 ? { name: match[0].name, upi: match[0].upi } : undefined, amount: spokenAmount(text) }
  }
  for (const [screen, re] of SCREENS) if (re.test(text)) return { kind: 'open', screen }
  return { kind: 'question', text }
}
