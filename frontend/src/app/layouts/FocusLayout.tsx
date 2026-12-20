import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import { ShieldLogo } from '../../components/ShieldLogo'
import { RequireSession } from '../../features/session/RequireSession'

/**
 * The payment flow: no menus, nothing to tap by accident. Only a way out.
 * The same narrow column on phone and laptop keeps the decision in one place.
 */
export function FocusLayout() {
  const { t } = useTranslation()
  return (
    <RequireSession>
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between px-5 py-4">
        <ShieldLogo size={36} />
        <Link
          to="/"
          aria-label={t('shell.cancelAndGoHome')}
          className="inline-flex size-11 items-center justify-center rounded-[14px] border border-line bg-white text-ink"
        >
          <X size={22} aria-hidden />
        </Link>
      </header>
      <main id="main" className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-10">
        <Outlet />
      </main>
    </div>
    </RequireSession>
  )
}
