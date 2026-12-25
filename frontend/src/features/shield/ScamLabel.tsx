import { Flag, ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import { SCAM_FROM, type ReportInfo } from '../account/community'

/**
 * What other people said about this receiver, like a caller-ID app does for calls.
 * Enough different people reported it: SCAM, in red, for everyone. Fewer: "reported, not confirmed yet".
 * It is a warning, not a block: the payment still goes through our check, and only that can stop it.
 */
export function ScamLabel({ info, className }: { info: ReportInfo; className?: string }) {
  const { t } = useTranslation()
  if (!info.count) return null
  const scam = info.count >= SCAM_FROM
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-2xl p-3.5',
        scam ? 'bg-danger text-white' : 'border border-[rgb(242_96_12/0.3)] bg-caution-100 text-ink',
        className,
      )}
    >
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', scam ? 'bg-white/20' : 'bg-white text-caution-600')}>
        {scam ? <ShieldAlert size={22} aria-hidden /> : <Flag size={20} aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-extrabold">{t(scam ? 'scamLabel.scam' : 'scamLabel.reported', { count: info.count, formatted: info.count.toLocaleString('en-IN') })}</span>
        <span className="text-[13px] leading-[19px] opacity-95">
          {info.kind ? `${t(`report2.kinds.${info.kind}`)}. ` : ''}
          {t(scam ? 'scamLabel.scamBody' : 'scamLabel.reportedBody')}
        </span>
      </span>
    </div>
  )
}
