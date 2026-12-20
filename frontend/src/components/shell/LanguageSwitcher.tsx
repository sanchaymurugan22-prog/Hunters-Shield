import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../../i18n'
import { LANGUAGE_NAMES } from '../../i18n/languageNames'
import { cn } from '../../lib/cn'
import { updateSession } from '../../features/session/session'

export function LanguageSwitcher({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  const { t, i18n } = useTranslation()
  const current = (SUPPORTED_LANGUAGES as readonly string[]).includes(i18n.resolvedLanguage ?? '')
    ? (i18n.resolvedLanguage as LanguageCode)
    : 'en'

  return (
    <label
      className={cn(
        'relative inline-flex h-11 items-center gap-2 rounded-[14px] border px-3 text-sm font-semibold',
        onDark ? 'border-white/15 bg-white/8 text-white' : 'border-line bg-white text-ink',
        className,
      )}
    >
      <Languages size={18} aria-hidden />
      <span className="sr-only">{t('shell.language')}</span>
      <select
        value={current}
        onChange={(e) => {
          updateSession({ languageChosen: true })
          void i18n.changeLanguage(e.target.value)
        }}
        className="cursor-pointer appearance-none border-0 bg-transparent pr-1 font-semibold text-inherit outline-none"
      >
        {SUPPORTED_LANGUAGES.map((code) => (
          <option key={code} value={code} className="text-ink">
            {LANGUAGE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  )
}
