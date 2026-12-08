import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Lock, LogOut, Shield, Sparkles } from 'lucide-react';
import { BackendStatusPill } from '../../components/BackendStatusPill';
import { useAuth } from '../../context/AuthContext';
import { API_BASE } from '../../services/apiClient';
import { useLanguage } from '../../context/LanguageContext';
import { saveUserProfile } from '../../services/firestoreService';

const ROADMAP_MODULES = [
  { name: 'Money Mule Network Detection', status: 'Planned Architecture' },
  { name: 'Transaction Graph Analysis', status: 'Planned Architecture' },
  { name: 'Cybercrime Complaint Drafting (1930 / cybercrime.gov.in)', status: 'Planned Architecture' },
  { name: 'Google Gemini Conversational AI Assistant', status: 'Deferred (Rule-Based V3 Active)' },
  { name: 'Authorised Bank / UPI Payment Rail Integration', status: 'Requires Authorised PSP APIs' },
];

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, isFirebaseConfigured } = useAuth();
  const { language, setLanguage, supportedLanguages } = useLanguage();

  const handleLanguageChange = async (code: typeof language) => {
    setLanguage(code);
    if (user && !user.isDemoUser) {
      await saveUserProfile(user.uid, {
        email: user.email,
        displayName: user.displayName,
        language: code,
      }).catch(() => undefined);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <div className="hs-kicker">Account &amp; Safety Preferences</div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#10284b] tracking-tight mt-1 mb-1">
          Settings &amp; Security Architecture
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="hs-card-surface p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#10284b]">
            <Globe className="w-4 h-4 text-[#1769d2]" />
            <span>Preferred Language</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {supportedLanguages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleLanguageChange(lang.code)}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                  language === lang.code
                    ? 'border-[#1769d2] bg-[#f3f8ff] font-bold text-[#10284b]'
                    : 'border-[#e5ebf2] bg-white text-[#61738a]'
                }`}
              >
                <span className="block">{lang.nativeName}</span>
                <small className="text-[10px] text-[#8b98a8]">{lang.englishName}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="hs-card-surface p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#10284b]">
            <Lock className="w-4 h-4 text-[#159768]" />
            <span>Session &amp; Privacy</span>
          </div>
          <div className="rounded-xl border border-[#e5ebf2] bg-white p-3.5 text-xs space-y-2">
            <div>
              <strong>Signed in as:</strong> {user?.displayName} ({user?.email})
            </div>
            <div>
              <strong>Auth Mode:</strong>{' '}
              {user?.isDemoUser
                ? 'Local Prototype Session'
                : isFirebaseConfigured
                  ? 'Firebase Authentication (hunters-shield)'
                  : 'Local Session'}
            </div>
            <div>
              <strong>ML API Endpoint:</strong>{' '}
              <code className="font-mono text-[11px]">{API_BASE}</code>
            </div>
            <div className="pt-0.5">
              <BackendStatusPill />
            </div>
            <p className="text-[11px] text-[#718096] pt-1 m-0">
              Hunter&apos;s Shield never stores UPI PINs, OTPs, or banking passwords.
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/auth', { replace: true });
            }}
            className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2 hover:bg-red-100 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>

          <div className="pt-2 border-t border-[#eef2f6]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#10284b] mb-2">
              <Sparkles className="w-4 h-4 text-[#f28a32]" />
              <span>Future Extension Modules (Not Yet Operational)</span>
            </div>
            <ul className="space-y-1.5 pl-0 list-none m-0">
              {ROADMAP_MODULES.map((m) => (
                <li
                  key={m.name}
                  className="flex items-center justify-between gap-2 text-[11px] bg-white border border-[#e5ebf2] rounded-lg px-3 py-2"
                >
                  <span className="flex items-center gap-1.5 text-[#263951]">
                    <Shield className="w-3.5 h-3.5 text-[#1769d2]" />
                    {m.name}
                  </span>
                  <span className="text-[10px] font-semibold text-[#718096]">{m.status}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
