import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import { openVoice } from './open'

/** "Talk to Hunter" as a clear bar with moving sound waves, for Home. */
export function VoiceBar({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={openVoice}
      className={cn('card press flex w-full cursor-pointer items-center gap-4 py-2 pr-2 pl-5 text-left font-sans text-ink', className)}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-extrabold">{t('voice.open')}</span>
        <span className="truncate text-[13px] text-ink-muted">“{t('voice.example.pay')}”</span>
      </span>
      <span aria-hidden className="bg-scan flex h-13 w-20 shrink-0 items-center justify-center gap-1 rounded-[18px] shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]">
        {[12, 22, 16, 24, 13].map((h, i) => (
          <span key={i} className="voice-bar" style={{ height: h, animationDelay: `${i * -170}ms` }} />
        ))}
      </span>
    </button>
  )
}
