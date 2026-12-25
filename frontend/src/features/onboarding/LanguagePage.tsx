import { CheckCircle2, Languages, Mic } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../../i18n'
import { LANGUAGE_NAMES } from '../../i18n/languageNames'
import { ButtonLink, IconTile, Toggle } from '../../components/ui'
import { cn } from '../../lib/cn'
import { canListen, listen } from '../../lib/voice'
import { homeFor, updateSession, useSession } from '../session/session'

/** Words people say for each language, in English and in the language itself. */
const SPOKEN: Record<LanguageCode, RegExp> = {
  en: /english|अंग्रेज़ी|ஆங்கிலம்/i,
  ta: /tamil|தமிழ்/i,
  hi: /hindi|हिंदी|हिन्दी/i,
  te: /telugu|తెలుగు/i,
  kn: /kannada|ಕನ್ನಡ/i,
  ml: /malayalam|മലയാളം/i,
  bn: /bengali|bangla|বাংলা/i,
  mr: /marathi|मराठी/i,
}

/** Choose the app's language. Changes the app immediately, so people see what they chose. */
export function LanguagePage() {
  const { t, i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? 'en') as LanguageCode
  const [showEnglish, setShowEnglish] = useState(() => localStorage.getItem('hs.showEnglish') === '1')
  const [voiceNote, setVoiceNote] = useState<'listening' | 'notHeard' | 'noVoice' | null>(null)

  const pickByVoice = async () => {
    if (!canListen()) return setVoiceNote('noVoice')
    setVoiceNote('listening')
    // Listen in Indian English, which also recognises most language names said in English.
    const heard = (await listen('en')) ?? ''
    const found = SUPPORTED_LANGUAGES.find((code) => SPOKEN[code].test(heard))
    if (!found) return setVoiceNote('notHeard')
    setVoiceNote(null)
    void i18n.changeLanguage(found)
  }
  const session = useSession()
  const next = homeFor({ ...session, languageChosen: true })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <IconTile size="md">
          <Languages size={24} />
        </IconTile>
        <h1 className="m-0 mt-2 text-[26px] font-extrabold">{t('language.title')}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{t('language.body')}</p>
      </div>

      <div role="radiogroup" aria-label={t('language.title')} className="grid grid-cols-2 gap-3">
        {SUPPORTED_LANGUAGES.map((code) => {
          const selected = code === current
          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={selected}
              lang={code}
              onClick={() => void i18n.changeLanguage(code)}
              className={cn(
                'relative flex cursor-pointer flex-col gap-1 rounded-2xl bg-white px-4 py-3.5 text-left shadow-[var(--shadow-card)] transition',
                selected ? 'border-2 border-blue-600' : 'border border-line hover:border-blue-500',
              )}
            >
              <span className="text-xl font-semibold text-ink">{LANGUAGE_NAMES[code]}</span>
              <span lang="en" className="text-[13px] text-ink-muted">
                {t(`language.english.${code}`)}
              </span>
              {selected ? <CheckCircle2 size={20} aria-hidden className="absolute top-3 right-3 text-blue-600" /> : null}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => void pickByVoice()}
        className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 text-left shadow-[var(--shadow-card)]"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
          <Mic size={20} aria-hidden />
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-[15px] font-semibold">{t('language.voiceTitle')}</span>
          <span className="text-[13px] text-ink-muted" role={voiceNote ? 'status' : undefined}>
            {voiceNote ? t(`language.voice.${voiceNote}`) : t('language.voiceBody')}
          </span>
        </span>
      </button>

      {current !== 'en' ? (
        <div className="rounded-2xl bg-surface-soft px-4">
          <Toggle
            label={t('language.alsoEnglish')}
            checked={showEnglish}
            onChange={(on) => {
              setShowEnglish(on)
              localStorage.setItem('hs.showEnglish', on ? '1' : '0')
            }}
          />
        </div>
      ) : null}

      <ButtonLink to={next} onClick={() => updateSession({ languageChosen: true })} size="lg" block className="mt-2">
        {t('common.continue')}
      </ButtonLink>
    </div>
  )
}
