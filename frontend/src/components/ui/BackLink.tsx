import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function BackLink({ to }: { to: string }) {
  const { t } = useTranslation()
  return (
    <Link
      to={to}
      aria-label={t('common.back')}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border border-line bg-white/70 text-ink"
    >
      <ChevronLeft size={22} aria-hidden />
    </Link>
  )
}
