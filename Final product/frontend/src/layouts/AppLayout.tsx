import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bot,
  Home,
  LogOut,
  QrCode,
  Receipt,
  Settings,
  ShieldAlert,
} from 'lucide-react';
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

export const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { languageOption } = useLanguage();

  const initials = (user?.displayName || user?.email || 'U').trim().charAt(0).toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/auth', { replace: true });
  };

  return (
    <div className="w-full min-h-dvh md:h-dvh md:overflow-hidden grid grid-cols-1 md:grid-cols-[225px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)] pb-[78px] md:pb-0">
      {/* Desktop Sidebar full-height flush to left edge */}
      <aside className="hidden md:flex flex-col h-dvh overflow-y-auto px-[17px] py-[22px] hs-sidebar-bg text-white">
        <div className="flex items-center gap-2.5 px-[9px] pb-[22px] text-[13px] font-black tracking-[1px]">
          <ShieldLogo variant="sidebar" className="w-[34px] h-[40px] flex-none" />
          <span>
            HUNTER&apos;S <em className="not-italic text-[#ffad62]">SHIELD</em>
          </span>
        </div>

        <div className="flex items-center gap-2.5 p-3 rounded-[14px] bg-white/[0.09] mb-5">
          <div className="w-[37px] h-[37px] rounded-full grid place-items-center bg-gradient-to-br from-[#ffc184] to-[#f28a32] text-[#10284b] font-extrabold text-sm flex-none">
            {initials}
          </div>
          <div className="min-w-0">
            <strong className="block text-[12px] truncate">
              {user?.displayName || 'User'}
            </strong>
            <small className="block text-[10px] text-[#c5d8eb] mt-[3px] truncate">
              {user?.isDemoUser ? 'Local Prototype' : languageOption.englishName}
            </small>
          </div>
        </div>

        <div className="text-[9px] tracking-[1.6px] uppercase text-[#a9c0d8] px-3 pb-[9px] font-extrabold">
          Menu
        </div>

        <nav className="grid gap-[4px]" aria-label="Primary Navigation">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 rounded-[11px] px-3 py-[10px] text-[11.5px] font-bold transition ${
                    isActive
                      ? 'bg-white/[0.15] text-white shadow-[inset_3px_0_#ff9b49]'
                      : 'text-[#d7e5f4] hover:bg-white/[0.09]'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-none" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto pt-4">
          <div className="px-[11px] pb-3 text-[#c7d8e9] text-[9.5px] leading-[1.6]">
            <b className="block text-white text-[10px] mb-[4px]">Stay safe while you pay</b>
            {languageOption.safetyBanner}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-[11.5px] font-bold text-[#ffd6b0] hover:bg-white/[0.09] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Header */}
      <header className="md:hidden h-[64px] px-4 flex items-center justify-between bg-gradient-to-r from-white/98 to-[#f4f8ff]/96 border-b border-[#e3eaf3] shadow-[0_5px_18px_rgba(25,55,91,0.07)] sticky top-0 z-20 backdrop-blur-md">
        <div className="flex items-center gap-2 text-[#10284b] text-[13px] font-black tracking-[1px]">
          <ShieldLogo variant="mobile" className="w-[30px] h-[35px]" />
          <span>
            HUNTER&apos;S <em className="not-italic text-[#f28a32]">SHIELD</em>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/transactions')}
            aria-label="Activity and Bills"
            className="h-9 w-9 rounded-xl border border-[#e5ebf2] bg-white text-[#53667e] grid place-items-center"
          >
            <Receipt className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className="h-9 w-9 rounded-xl border border-[#e5ebf2] bg-white text-[#53667e] grid place-items-center"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="h-9 w-9 rounded-xl border border-[#e5ebf2] bg-white text-[#53667e] grid place-items-center"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area fitted across viewport */}
      <main className="min-w-0 md:h-dvh md:overflow-y-auto px-[14px] sm:px-[clamp(20px,3.5vw,44px)] pt-5 md:pt-7 pb-8 md:pb-10 hs-main-bg">
        <div className="max-w-[1320px] mx-auto w-full">
          <Outlet />
        </div>
      </main>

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
