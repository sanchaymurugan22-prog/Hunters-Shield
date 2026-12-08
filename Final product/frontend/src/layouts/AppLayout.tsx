import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bot,
  Home,
  LogOut,
  QrCode,
  Receipt,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BackendStatusPill } from '../components/BackendStatusPill';
import { ShieldLogo } from '../components/ShieldLogo';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface NavItem {
  to: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DESKTOP_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Home', mobileLabel: 'Home', icon: Home },
  { to: '/scam-detection', label: 'Scam Exposure', mobileLabel: 'Scam', icon: ShieldAlert },
  { to: '/fraud-detection', label: 'Fraud Check', mobileLabel: 'Check', icon: QrCode },
  { to: '/analyst', label: 'Analyst Overview', mobileLabel: 'Analyst', icon: BarChart3 },
  { to: '/transactions', label: 'Activity & Bills', mobileLabel: 'Activity', icon: Receipt },
  { to: '/assistant', label: 'Safety Assistant', mobileLabel: 'Assistant', icon: Bot },
  { to: '/settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

const MOBILE_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Home', mobileLabel: 'Home', icon: Home },
  { to: '/scam-detection', label: 'Scam Exposure', mobileLabel: 'Scam', icon: ShieldAlert },
  { to: '/fraud-detection', label: 'Fraud Check', mobileLabel: 'Pay Check', icon: ArrowLeftRight },
  { to: '/analyst', label: 'Analyst Overview', mobileLabel: 'Overview', icon: BarChart3 },
  { to: '/assistant', label: 'Safety Assistant', mobileLabel: 'Assistant', icon: Bot },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Payments & Safety Console',
  '/scam-detection': 'Scam Exposure Detection',
  '/fraud-detection': 'Transaction Fraud Check',
  '/analyst': 'Fraud Analyst Overview',
  '/transactions': 'Activity & Simulated Bills',
  '/assistant': 'Safety Assistant',
  '/settings': 'Account & Security Settings',
};

export const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { languageOption } = useLanguage();

  const initials = (user?.displayName || user?.email || 'U').trim().charAt(0).toUpperCase();
  const currentTitle = ROUTE_TITLES[location.pathname] || "Hunter's Shield";

  const handleLogout = async () => {
    await logout();
    navigate('/auth', { replace: true });
  };

  return (
    <div className="w-full min-h-dvh md:h-dvh md:overflow-hidden grid grid-cols-1 md:grid-cols-[235px_minmax(0,1fr)] lg:grid-cols-[256px_minmax(0,1fr)] pb-[78px] md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col h-dvh overflow-y-auto px-4 py-5 hs-sidebar-bg text-white border-r border-white/10">
        <div className="flex items-center gap-2.5 px-2.5 pb-5 text-[13.5px] font-black tracking-[1.1px]">
          <ShieldLogo variant="sidebar" className="w-[34px] h-[40px] flex-none" />
          <span>
            HUNTER&apos;S <em className="not-italic text-[#ffad62]">SHIELD</em>
          </span>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.09] border border-white/10 backdrop-blur-sm mb-5">
          <div className="w-9 h-9 rounded-full grid place-items-center bg-gradient-to-br from-[#ffc184] to-[#f28a32] text-[#0c2142] font-extrabold text-sm flex-none shadow-sm">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <strong className="block text-[12px] font-bold truncate">
              {user?.displayName || 'User'}
            </strong>
            <small className="flex items-center gap-1.5 text-[10px] text-[#c5d8eb] mt-0.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#38d399]" />
              {user?.isDemoUser ? 'Local Prototype' : languageOption.englishName}
            </small>
          </div>
        </div>

        <div className="text-[9.5px] tracking-[1.8px] uppercase text-[#9db6d1] px-3 pb-2 font-extrabold">
          Workspace
        </div>

        <nav className="grid gap-1" aria-label="Primary Navigation">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-bold transition ${
                    isActive
                      ? 'bg-white/[0.16] text-white shadow-[inset_3px_0_#ff9b49,0_8px_20px_rgba(0,0,0,0.12)]'
                      : 'text-[#d7e5f4] hover:bg-white/[0.08] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-none" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 space-y-2.5">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 text-[#c7d8e9] text-[10px] leading-[1.6]">
            <b className="flex items-center gap-1.5 text-white text-[10.5px] mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#55d39a]" />
              Stay safe while you pay
            </b>
            {languageOption.safetyBanner}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12px] font-bold text-[#ffd6b0] hover:bg-white/[0.08] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Header */}
      <header className="md:hidden h-[64px] px-4 flex items-center justify-between bg-white/95 border-b border-[#e2e8f0] shadow-[0_4px_18px_rgba(16,40,75,0.06)] sticky top-0 z-20 backdrop-blur-md">
        <div className="flex items-center gap-2 text-[#0c2142] text-[13px] font-black tracking-[1px]">
          <ShieldLogo variant="mobile" className="w-[29px] h-[34px]" />
          <span>
            HUNTER&apos;S <em className="not-italic text-[#f28a32]">SHIELD</em>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/transactions')}
            aria-label="Activity and Bills"
            className="h-9 w-9 rounded-xl border border-[#e2e8f0] bg-white text-[#53667e] grid place-items-center"
          >
            <Receipt className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className="h-9 w-9 rounded-xl border border-[#e2e8f0] bg-white text-[#53667e] grid place-items-center"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="h-9 w-9 rounded-xl border border-[#e2e8f0] bg-white text-[#53667e] grid place-items-center"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area with Sticky Frosted Topbar */}
      <div className="min-w-0 md:h-dvh flex flex-col hs-main-bg overflow-hidden">
        <header className="hidden md:flex items-center justify-between gap-4 px-6 lg:px-9 h-[62px] flex-none bg-white/75 backdrop-blur-md border-b border-[#e2ebf5]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-2 w-2 rounded-full bg-[#159768]" />
            <span className="text-[13px] font-extrabold text-[#0c2142] truncate">
              {currentTitle}
            </span>
            <span className="hidden lg:inline-flex items-center rounded-full bg-[#eef5ff] px-2.5 py-0.5 text-[10px] font-bold text-[#1769d2]">
              Zero PIN / OTP Storage
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-none">
            <BackendStatusPill />
            <button
              type="button"
              onClick={() => navigate('/scam-detection')}
              className="rounded-xl border border-[#dce6f2] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0c2142] hover:border-[#1769d2] hover:text-[#1769d2] transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#f28a32]" />
              <span>Quick Scam Check</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/scam-detection')}
              aria-label="Alerts"
              className="h-9 w-9 rounded-xl border border-[#dce6f2] bg-white text-[#53667e] relative grid place-items-center hover:border-[#9dc0ea] transition cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <i className="absolute right-2 top-2 w-1.5 h-1.5 rounded-full bg-[#f28a32]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              aria-label="Profile and settings"
              className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#0c2142] to-[#1769d2] text-white font-extrabold text-xs grid place-items-center shadow-sm hover:-translate-y-0.5 transition cursor-pointer"
            >
              {initials}
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 md:overflow-y-auto px-4 sm:px-6 lg:px-9 py-5 md:py-6">
          <div className="max-w-[1440px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden grid grid-cols-5 fixed left-0 right-0 bottom-0 z-30 px-1.5 pt-2 pb-[calc(9px+env(safe-area-inset-bottom))] hs-mobile-nav-bg border-t border-white/15"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-[3px] py-1 px-0.5 text-[9px] font-extrabold min-w-0 ${
                  isActive ? 'text-white' : 'text-[#c7d8e9]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid place-items-center rounded-[9px] px-3 py-1 ${
                      isActive ? 'bg-white/[0.16]' : ''
                    }`}
                  >
                    <Icon className="w-[17px] h-[17px]" />
                  </span>
                  <span className="truncate max-w-full">{item.mobileLabel}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
