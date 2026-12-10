import { useTranslation } from 'react-i18next'

/** "Step 2 of 4" with a gradient progress bar. */
export function StepProgress({ step, total }: { step: number; total: number }) {
  const { t } = useTranslation()
  const label = t('onboarding.stepOf', { step, total })
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-ink-muted">{label}</span>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        className="h-1.5 rounded-full bg-blue-100"
      >
        <div className="bg-brand h-1.5 rounded-full transition-[width]" style={{ width: `${(step / total) * 100}%` }} />
      </div>
    </div>
  )
}
