import { BellRing, ShieldCheck, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'
import { Brand } from '../../components/shell/Brand'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'

const PROMISES = [
  { key: 'check', icon: ShieldCheck },
  { key: 'warn', icon: BellRing },
  { key: 'family', icon: Users },
] as const

/**
 * Sign-up and setup screens. Laptop: brand story on the left, the form on the right.
 * Phone: just the form, with the logo on top.
 */
export function OnboardingLayout() {
  const { t } = useTranslation()
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(420px,5fr)_7fr]">
      <aside className="bg-mesh-dark relative hidden flex-col justify-between gap-10 overflow-hidden p-12 text-white lg:flex">
        <Brand onDark />
        <div className="flex flex-col gap-6">
          <h2 className="m-0 max-w-md text-4xl leading-tight font-extrabold">{t('app.tagline')}</h2>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {PROMISES.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-center gap-3 text-[15px] text-[#c7d2fe]">
                <span className="inline-flex size-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white">
                  <Icon size={20} aria-hidden />
                </span>
                {t(`onboarding.promise.${key}`)}
              </li>
            ))}
          </ul>
        </div>
        <span aria-hidden className="bg-tricolour h-1 w-24 rounded-sm" />
      </aside>
      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between gap-3 px-5 py-4 lg:justify-end lg:px-10 lg:py-6">
          <Brand className="lg:hidden" />
          <LanguageSwitcher />
        </header>
        <main id="main" className="flex flex-1 justify-center px-5 pb-10 lg:items-center lg:px-10">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
