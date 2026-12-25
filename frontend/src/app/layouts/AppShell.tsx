import { Mic, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Brand } from '../../components/shell/Brand'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'
import { cn } from '../../lib/cn'
import { RequireSession } from '../../features/session/RequireSession'
import { ScamNumberSync } from '../../features/account/ScamNumberSync'
import { HunterVoice } from '../../features/voice/HunterVoice'
import { openVoice } from '../../features/voice/open'
import { useAccount } from '../../features/account/useAccount'
import { Avatar } from '../../components/ui'
import { isAndroidApp } from '../../lib/native'
import { SIDEBAR, TABS, type NavItem } from '../navigation'

function Sidebar() {
  const { t } = useTranslation()
  const { name } = useAccount()
  return (
    <nav
      aria-label={t('shell.mainMenu')}
      className="bg-mesh-dark sticky top-0 isolate hidden h-dvh w-66 shrink-0 flex-col gap-4 overflow-hidden px-4 pt-6 pb-4 text-white shadow-[inset_-1px_0_0_rgb(255_255_255/0.06)] lg:flex"
    >
      <span aria-hidden className="rosette absolute -bottom-40 -left-36 -z-10 size-[420px] opacity-[0.1]" />
      <Brand onDark className="px-2" />
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 [scrollbar-width:none]">
      {SIDEBAR.map((group) => (
        <div key={group.section} className="flex flex-col gap-0.5">
          <span className="px-3 pb-1.5 text-[11.5px] font-bold tracking-[0.8px] text-[#8f9bc4] uppercase">
            {t(`nav.section.${group.section}`)}
          </span>
          {group.items.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] font-semibold no-underline transition',
                  isActive ? 'nav-active text-white' : 'text-[#c7d2fe] hover:bg-white/6 hover:text-white',
                )
              }
            >
              <item.icon size={20} aria-hidden />
              {t(`nav.${item.key}`)}
            </NavLink>
          ))}
        </div>
      ))}
      </div>
      <button
        type="button"
        onClick={openVoice}
        className="press flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-0 bg-[linear-gradient(170deg,#ffd68a,#ffad33)] px-4 font-sans text-[15px] font-extrabold text-[#1b1240] shadow-[0_14px_26px_-14px_rgb(255_170_50/0.8),inset_0_1px_0_rgb(255_255_255/0.6)]"
      >
        <Mic size={20} aria-hidden />
        {t('voice.open')}
      </button>
      <LanguageSwitcher onDark />
      <NavLink
        to="/profile"
        aria-label={`${t('nav.profile')}, ${name}`}
        className={({ isActive }) =>
          cn('flex shrink-0 items-center gap-3 rounded-2xl p-2 text-white no-underline transition hover:bg-white/8', isActive && 'bg-white/10')
        }
      >
        <Avatar name={name} className="size-10 text-sm" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-bold">{name}</span>
          <span className="flex items-center gap-2 text-[13px] text-[#b9c3ea]">
            <span aria-hidden className="live-dot" />
            {t('shell.protectionOn')}
          </span>
        </span>
      </NavLink>
    </nav>
  )
}

function Tab({ item }: { item: NavItem }) {
  const { t } = useTranslation()
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        cn(
          'flex flex-col items-center gap-0.5 text-xs font-bold no-underline transition active:scale-95 [&>span]:transition',
          isActive ? 'text-blue-600 [&>span]:bg-blue-100' : 'text-ink-muted',
        )
      }
    >
      <span className="flex h-8 w-13 items-center justify-center rounded-2xl">
        <item.icon size={23} aria-hidden />
      </span>
      {t(`nav.${item.key}`)}
    </NavLink>
  )
}

function TabBar() {
  const { t } = useTranslation()
  const Centre = TABS.centre.icon
  return (
    <nav
      aria-label={t('shell.mainMenu')}
      className="tabbar-float fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),12px)] z-30 grid grid-cols-5 items-start rounded-[28px] px-1.5 pt-2 pb-2 lg:hidden"
    >
      {TABS.left.map((item) => (
        <Tab key={item.key} item={item} />
      ))}
      <NavLink to={TABS.centre.to} aria-label={t('nav.scan')} className="-mt-7 flex justify-center transition active:scale-95">
        <span className="rounded-[24px] bg-[conic-gradient(from_200deg,#ffd37a,#ff8fb8,#a58bff,#6fd6ff,#7cf0bf,#ffd37a)] p-[3px] shadow-[0_16px_30px_-10px_rgb(232_54_138/0.65)]">
          <span className="bg-scan relative inline-flex size-15 items-center justify-center overflow-hidden rounded-[21px] border-[3px] border-white text-white">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.3)_0%,rgb(255_255_255/0)_100%)]" />
            <Centre size={26} aria-hidden className="relative" />
            <span aria-hidden className="scan-line absolute inset-x-3.5 top-1/2 -mt-px h-0.5 rounded-full bg-white" />
          </span>
        </span>
      </NavLink>
      {TABS.right.map((item) => (
        <Tab key={item.key} item={item} />
      ))}
    </nav>
  )
}

const TAB_PATHS = new Set([...TABS.left, ...TABS.right].map((t) => t.to))

/**
 * The main app frame. Laptop (1024px and wider): dark sidebar on the left.
 * Phone and tablet: each screen has its own header (as in the designs), and the four
 * main tabs (Home, Report, History, Profile) show the bottom menu with the big Scan QR button.
 */
export function AppShell() {
  const { pathname } = useLocation()
  const showTabs = TAB_PATHS.has(pathname)
  return (
    <RequireSession>
      {isAndroidApp() ? <ScamNumberSync /> : null}
      <div className="min-h-dvh lg:flex">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <main
            id="main"
            className={cn(
              'mx-auto w-full max-w-[1180px] px-5 pt-5 sm:px-6 lg:px-10 lg:pt-7 lg:pb-12',
              showTabs ? 'pb-36' : 'pb-10',
            )}
          >
            <div key={pathname} className="page-in">
              <Outlet />
            </div>
          </main>
        </div>
        {showTabs ? <TabBar /> : null}
        {/* Not on the PIN and amount screens: nothing should cover them or listen there. */}
        {pathname.startsWith('/pay/') ? null : <HunterVoice />}
      </div>
    </RequireSession>
  )
}

/** Small reassurance used by the onboarding layout as well. */
export function ProtectionPill() {
  const { t } = useTranslation()
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[rgb(29_78_216/0.25)] py-1.5 pr-3 pl-2 text-[13px] font-bold text-[#dde3ff]">
      <ShieldCheck size={16} aria-hidden />
      {t('shell.protectionOn')}
    </span>
  )
}
