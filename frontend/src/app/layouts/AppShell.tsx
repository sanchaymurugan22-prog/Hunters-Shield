import { ShieldCheck, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Brand } from '../../components/shell/Brand'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'
import { cn } from '../../lib/cn'
import { RequireSession } from '../../features/session/RequireSession'
import { ScamNumberSync } from '../../features/account/ScamNumberSync'
import { isAndroidApp } from '../../lib/native'
import { SIDEBAR, TABS, type NavItem } from '../navigation'

function Sidebar() {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('shell.mainMenu')}
      className="bg-mesh-dark sticky top-0 isolate hidden h-dvh w-66 shrink-0 flex-col gap-5 overflow-x-hidden overflow-y-auto px-4 py-5 text-white shadow-[inset_-1px_0_0_rgb(255_255_255/0.06)] lg:flex [&>*]:shrink-0"
    >
      <span aria-hidden className="rosette absolute -bottom-40 -left-36 -z-10 size-[420px] opacity-[0.1]" />
      <Brand onDark className="px-2" />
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
                  'flex items-center gap-3 rounded-xl px-3 py-2.25 text-[14.5px] font-semibold no-underline transition',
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
      <div className="flex-1" />
      <div className="flex flex-col gap-2 rounded-2xl border border-[rgb(52_211_153/0.25)] bg-[linear-gradient(135deg,rgb(18_161_80/0.24)_0%,rgb(255_255_255/0.04)_100%)] p-3.5">
        <span className="flex items-center gap-2 text-[13px] font-bold">
          <span aria-hidden className="size-2 rounded-full bg-[#34d399]" />
          {t('shell.protectionOn')}
        </span>
        <span className="text-xs leading-[17px] text-[#a9b3d6]">{t('shell.protectionNote')}</span>
      </div>
      <LanguageSwitcher onDark />
      <NavLink
        to="/profile"
        className={({ isActive }) =>
          cn('flex items-center gap-3 rounded-xl p-2 text-white no-underline', isActive && 'bg-white/10')
        }
      >
        <span className="bg-brand inline-flex size-10 items-center justify-center rounded-full">
          <User size={20} aria-hidden />
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-bold">{t('nav.profile')}</span>
          <span className="text-xs text-[#a9b3d6]">{t('shell.profileAndSettings')}</span>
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
          'flex flex-col items-center gap-1 py-1 text-[11.5px] font-bold no-underline',
          isActive ? 'text-blue-600' : 'text-ink-muted',
        )
      }
    >
      <item.icon size={24} aria-hidden />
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
      <NavLink to={TABS.centre.to} aria-label={t('nav.scan')} className="-mt-7 flex justify-center">
        <span className="rounded-[24px] bg-[conic-gradient(from_200deg,#ffd37a,#ff8fb8,#a58bff,#6fd6ff,#7cf0bf,#ffd37a)] p-[3px] shadow-[0_16px_30px_-10px_rgb(232_54_138/0.65)]">
          <span className="bg-scan relative inline-flex size-15 items-center justify-center overflow-hidden rounded-[21px] border-[3px] border-white text-white">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.3)_0%,rgb(255_255_255/0)_100%)]" />
            <Centre size={26} aria-hidden className="relative" />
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
            <Outlet />
          </main>
        </div>
        {showTabs ? <TabBar /> : null}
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
