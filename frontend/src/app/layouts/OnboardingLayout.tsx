import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Outlet, useMatches } from 'react-router'
import { Brand } from '../../components/shell/Brand'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'
import { LockScreen } from '../../features/session/LockScreen'
import { DEMO_UID } from '../../features/account/ledger'
import { hasPin } from '../../features/account/practice'
import { useUnlocked } from '../../features/session/lock'
import { useSession } from '../../features/session/session'
import type { Screen } from '../screens'

const PROMISES = ['check', 'talk', 'languages'] as const

/** The two example results on the story panel: what Hunter's Shield does, at a glance. */
function ExampleChecks() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      <div className="flex max-w-[420px] items-center gap-3.5 rounded-[22px] border border-white/18 bg-[linear-gradient(180deg,rgb(255_255_255/0.14)_0%,rgb(255_255_255/0.05)_100%)] px-4.5 py-4 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)] backdrop-blur-xl">
        <span className="font-display flex size-13 shrink-0 items-center justify-center rounded-full border-[5px] border-[#34d399] font-extrabold">
          8
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-[15px] font-extrabold">{t('onboarding.example.safeTitle')}</span>
          <span className="text-[13px] text-[#c7d2fe]">{t('onboarding.example.safeBody')}</span>
        </span>
        <span className="rounded-full bg-[#34d399] px-2.5 py-1 text-xs font-extrabold text-navy-900">
          {t('onboarding.example.green')}
        </span>
      </div>
      <div className="ml-9 flex max-w-[420px] items-center gap-3.5 rounded-[22px] border border-[rgb(252_165_165/0.3)] bg-[linear-gradient(135deg,rgb(239_68_68/0.3)_0%,rgb(255_255_255/0.05)_100%)] px-4.5 py-4 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)] backdrop-blur-xl">
        <span className="font-display flex size-13 shrink-0 items-center justify-center rounded-full border-[5px] border-[#f87171] font-extrabold">
          94
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-[15px] font-extrabold">{t('onboarding.example.scamTitle')}</span>
          <span className="text-[13px] text-[#fecaca]">{t('onboarding.example.scamBody')}</span>
        </span>
      </div>
    </div>
  )
}

/**
 * Sign-up and setup screens. Laptop: a story panel on the left that changes with each
 * screen, the form on the right. Phone: just the form.
 */
export function OnboardingLayout() {
  const { t } = useTranslation()
  const screen = (useMatches().at(-1)?.handle as { screen?: Screen } | undefined)?.screen
  const asideKey = screen?.id ?? 'login'
  const session = useSession()
  const uid = session.uid ?? DEMO_UID
  const unlocked = useUnlocked(uid)
  // Setup screens can change the PIN and the bank accounts, so they sit behind the app lock too once a PIN is set.
  if (screen?.path.startsWith('/setup/') && session.signedIn && uid !== DEMO_UID && hasPin(uid) && !unlocked) return <LockScreen uid={uid} name={session.name} />

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(460px,1fr)_minmax(520px,1fr)]">
      <aside className="bg-mesh-dark sticky top-0 isolate hidden h-dvh flex-col gap-7 overflow-hidden p-12 text-white lg:flex">
        <span aria-hidden className="rosette absolute -top-40 -right-48 -z-10 size-[620px] animate-[spin_180s_linear_infinite] opacity-[0.16]" />
        <Brand onDark />
        <div className="flex-1" />
        <h2 className="m-0 max-w-[460px] bg-[linear-gradient(90deg,#fff_0%,#ffd7b0_100%)] bg-clip-text text-[42px] leading-[50px] font-extrabold text-transparent">
          {t(`onboarding.aside.${asideKey}.title`)}
        </h2>
        <p className="m-0 max-w-[440px] text-[17px] leading-[27px] text-[#c7d2fe]">
          {t(`onboarding.aside.${asideKey}.body`)}
        </p>
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {PROMISES.map((key) => (
            <li key={key} className="flex items-center gap-3 text-[15.5px] text-[#e6eaff]">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[rgb(126_226_176/0.16)] text-[#7ee2b0]">
                <Check size={15} strokeWidth={3} aria-hidden />
              </span>
              {t(`onboarding.promise.${key}`)}
            </li>
          ))}
        </ul>
        <ExampleChecks />
        <div className="flex-1" />
        <span className="text-[13px] text-[#8a9ad6]">{t('onboarding.practiceNote')}</span>
      </aside>
      <div className="relative flex min-h-dvh flex-col">
        {screen?.id !== 'language' ? (
          <header className="absolute top-4 right-5 z-10 lg:static lg:flex lg:justify-end lg:px-10 lg:pt-6">
            <LanguageSwitcher />
          </header>
        ) : null}
        <main id="main" className="flex flex-1 justify-center px-6 pt-4 pb-8 lg:items-center lg:px-10 lg:py-12">
          <div className="rise flex w-full max-w-[460px] flex-col">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
