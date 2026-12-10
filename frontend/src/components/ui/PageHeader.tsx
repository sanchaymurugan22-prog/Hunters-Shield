import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

interface PageHeaderProps {
  title: string
  subtitle?: string
  /** Where the back arrow goes. Leave out on top-level screens. */
  backTo?: string
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, backTo, actions }: PageHeaderProps) {
  const { t } = useTranslation()
  return (
    <header className="flex flex-wrap items-center gap-3">
      {backTo ? (
        <Link
          to={backTo}
          aria-label={t('common.back')}
          className="inline-flex size-11 items-center justify-center rounded-[14px] border border-line bg-white text-ink"
        >
          <ChevronLeft size={22} aria-hidden />
        </Link>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="m-0 text-2xl font-extrabold lg:text-[28px]">{title}</h1>
        {subtitle ? <p className="m-0 text-sm text-ink-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  )
}
