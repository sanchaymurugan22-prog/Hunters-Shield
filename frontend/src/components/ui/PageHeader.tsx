import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

interface PageHeaderProps {
  title: string
  subtitle?: string
  /** Where the back arrow goes (phone). Leave out on top-level screens. */
  backTo?: string
  /** "Home / Pay" trail shown above the title on laptop. */
  crumbs?: { label: string; to: string }[]
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, backTo, crumbs, actions }: PageHeaderProps) {
  const { t } = useTranslation()
  return (
    <header className="flex flex-wrap items-center gap-3">
      {backTo ? (
        <Link
          to={backTo}
          aria-label={t('common.back')}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border border-line bg-white text-ink lg:hidden"
        >
          <ChevronLeft size={22} aria-hidden />
        </Link>
      ) : null}
      <div className="flex min-w-[15rem] flex-1 flex-col gap-0.5">
        {crumbs?.length ? (
          <nav aria-label={t('common.breadcrumb')} className="hidden text-sm text-ink-muted lg:block">
            {crumbs.map((c) => (
              <span key={c.to}>
                <Link to={c.to} className="font-semibold text-blue-600 no-underline">
                  {c.label}
                </Link>
                {' / '}
              </span>
            ))}
            <span aria-current="page">{title}</span>
          </nav>
        ) : null}
        <h1 className="m-0 text-2xl font-extrabold lg:text-[28px]">{title}</h1>
        {subtitle ? <p className="m-0 text-sm text-ink-muted lg:text-[15px]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  )
}
