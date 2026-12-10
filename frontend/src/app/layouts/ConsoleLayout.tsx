import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router'
import { Brand } from '../../components/shell/Brand'

/** Wide layout for the Bank Control Room and the Demo Control Panel (laptop screens). */
export function ConsoleLayout() {
  const { t } = useTranslation()
  return (
    <div className="min-h-dvh">
      <header className="bg-mesh-dark flex items-center gap-4 px-6 py-4 text-white lg:px-10">
        <Brand onDark className="flex-1" />
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#c7d2fe] no-underline hover:text-white">
          <ArrowLeft size={18} aria-hidden />
          {t('shell.backToApp')}
        </Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1400px] px-6 py-8 lg:px-10">
        <Outlet />
      </main>
    </div>
  )
}
