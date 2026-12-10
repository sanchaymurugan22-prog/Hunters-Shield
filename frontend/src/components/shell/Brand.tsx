import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { cn } from '../../lib/cn'
import { ShieldLogo } from '../ShieldLogo'

/** Logo, name and the small tricolour line under it. */
export function Brand({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  const { t } = useTranslation()
  return (
    <Link to="/" className={cn('flex items-center gap-3 no-underline', onDark ? 'text-white' : 'text-ink', className)}>
      <ShieldLogo size={40} />
      <span className="flex flex-col gap-1.5">
        <span className="font-display text-lg leading-none font-extrabold tracking-tight">{t('app.name')}</span>
        <span aria-hidden className="bg-tricolour h-[3px] w-14 rounded-sm" />
      </span>
    </Link>
  )
}
