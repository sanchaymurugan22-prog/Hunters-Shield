import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  Save,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { API_BASE } from '../../services/apiClient';
import { fetchUserSettings } from '../../services/firestoreService';
import type { LanguageCode, UserSafetyPreferences } from '../../types';

const ROADMAP_MODULES = [
  { name: 'Google Gemini Safety Assistant', status: 'Active (Hybrid V3 + Gemini)' },
  { name: 'Money Mule Network Detection', status: 'Planned Architecture' },
  { name: 'Transaction Graph Analysis', status: 'Planned Architecture' },
  { name: 'Cybercrime Complaint Drafting (1930)', status: 'Planned Architecture' },
  { name: 'Authorised Bank / UPI Payment Rail', status: 'Requires Authorised PSP APIs' },
];

const PREFS_STORAGE_KEY = 'hs_safety_prefs';

function readStoredPrefs(): UserSafetyPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserSafetyPreferences>;
      return {
        scamAlertsEnabled: parsed.scamAlertsEnabled ?? true,
        highRiskWarnings: parsed.highRiskWarnings ?? true,
        maskBalanceDefault: parsed.maskBalanceDefault ?? false,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    scamAlertsEnabled: true,
    highRiskWarnings: true,
    maskBalanceDefault: false,
  };
}

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, updateUserProfile, sendPasswordReset, isFirebaseConfigured } = useAuth();
  const { language, setLanguage, supportedLanguages } = useLanguage();

  const [fullName, setFullName] = useState(user?.displayName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(language);
  const [prefs, setPrefs] = useState<UserSafetyPreferences>(readStoredPrefs);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user?.displayName || '');
    setPhoneNumber(user?.phoneNumber || '');
  }, [user?.displayName, user?.phoneNumber]);

  useEffect(() => {
    setSelectedLang(language);
  }, [language]);

  useEffect(() => {
    if (!user || user.isDemoUser) return;
    let active = true;
    fetchUserSettings(user.uid)
      .then((remote) => {
        if (!active) return;
        if (remote.displayName) setFullName(remote.displayName);
        if (remote.phoneNumber !== undefined) setPhoneNumber(remote.phoneNumber);
        if (remote.preferences) {
          setPrefs((prev) => ({
            scamAlertsEnabled: remote.preferences?.scamAlertsEnabled ?? prev.scamAlertsEnabled,
            highRiskWarnings: remote.preferences?.highRiskWarnings ?? prev.highRiskWarnings,
            maskBalanceDefault:
              remote.preferences?.maskBalanceDefault ?? prev.maskBalanceDefault,
          }));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user]);

  const initials = (fullName || user?.email || 'U').trim().charAt(0).toUpperCase();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);

    const cleanedPhone = phoneNumber.trim();
    if (cleanedPhone && !/^[+\d\s()-]{7,20}$/.test(cleanedPhone)) {
      setSaveError('Please enter a valid phone number (7–20 digits/characters) or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      setLanguage(selectedLang, true);
      try {
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
      } catch {
        // Ignore storage issues
      }
      await updateUserProfile({
        displayName: fullName,
        phoneNumber: cleanedPhone,
        language: selectedLang,
        preferences: prefs,
      });
      setSaveMessage('Account details and safety preferences saved.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save settings right now.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email || user.isDemoUser || !isFirebaseConfigured) return;
    setResetMessage(null);
    try {
      await sendPasswordReset(user.email);
      setResetMessage(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setResetMessage(
        err instanceof Error ? err.message : 'Unable to send password reset email right now.',
      );
    }
  };

  const toggleItems: Array<{
    key: keyof UserSafetyPreferences;
    label: string;
    desc: string;
  }> = [
    {
      key: 'scamAlertsEnabled',
      label: 'Scam & Fraud Notification Alerts',
      desc: 'Show scam warnings and assessment results in the top notification bell.',
    },
    {
      key: 'highRiskWarnings',
      label: 'High-Risk Payment Warnings',
      desc: 'Highlight critical red-flag evidence when V3 scores exceed risk thresholds.',
    },
    {
      key: 'maskBalanceDefault',
      label: 'Privacy-First Balance Display',
      desc: 'Keep your preferred privacy mode ready across prototype dashboard views.',
    },
  ];

  return (
    <div className="space-y-6">
      <header className="text-center max-w-2xl mx-auto">
        <h1 className="text-2xl md:text-[30px] font-extrabold text-[#10284b] tracking-tight m-0">
          Settings
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left Card: Profile & Preferences */}
        <form
          onSubmit={handleSave}
          className="hs-card-surface p-5 md:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            {/* Compact Profile Identity Card */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3ecf6] bg-gradient-to-r from-[#f5f9ff] to-white p-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl grid place-items-center bg-gradient-to-br from-[#0c2142] to-[#1769d2] text-white font-extrabold text-base flex-none shadow-sm">
                  {initials}
                </div>
                <div className="min-w-0">
                  <strong className="block text-sm font-extrabold text-[#0c2142] truncate">
                    {fullName.trim() || user?.displayName || 'User'}
                  </strong>
                  <span className="block text-xs text-[#64748b] truncate">
                    {user?.email || 'No email linked'}
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-bold text-emerald-700 flex-none">
                <ShieldCheck className="w-3 h-3" />
                {user?.isDemoUser ? 'Prototype' : 'Verified'}
              </span>
            </div>

            {/* Profile Form Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="settings-name"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#394a60] mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#1769d2]" />
                  <span>Full Name</span>
                </label>
                <input
                  id="settings-name"
                  type="text"
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs text-[#0c2142] outline-none focus:border-[#1769d2]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-email"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#394a60] mb-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-[#1769d2]" />
                  <span>Email Address</span>
                </label>
                <input
                  id="settings-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                  className="w-full h-10 rounded-xl border border-[#e5ebf2] bg-[#f8fafc] px-3 text-xs text-[#64748b] outline-none cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-phone"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#394a60] mb-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#1769d2]" />
                  <span>Phone Number</span>
                </label>
                <input
                  id="settings-phone"
                  type="tel"
                  maxLength={20}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs text-[#0c2142] outline-none focus:border-[#1769d2]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-language"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#394a60] mb-1.5"
                >
                  <Globe className="w-3.5 h-3.5 text-[#1769d2]" />
                  <span>Preferred Language</span>
                </label>
                <select
                  id="settings-language"
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value as LanguageCode)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs font-semibold text-[#0c2142] outline-none focus:border-[#1769d2] cursor-pointer"
                >
                  {supportedLanguages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.englishName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Safety & Alert Toggles */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#10284b]">
                <BellRing className="w-3.5 h-3.5 text-[#f28a32]" />
                <span>Safety &amp; Alert Preferences</span>
              </div>

              <div className="grid gap-2">
                {toggleItems.map((item) => {
                  const enabled = prefs[item.key];
                  return (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#e5ebf2] bg-white px-3.5 py-2.5 cursor-pointer hover:border-[#b8d2ef] transition"
                    >
                      <div className="min-w-0">
                        <strong className="block text-xs text-[#0c2142]">{item.label}</strong>
                        <span className="block text-[10.5px] text-[#64748b] mt-0.5">
                          {item.desc}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() =>
                          setPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                        }
                        className="w-4 h-4 accent-[#1769d2] flex-none cursor-pointer"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {saveError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {saveError}
              </div>
            )}
            {saveMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none" />
                <span>{saveMessage}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="hs-btn-primary w-full flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Card: Security, Session & Roadmap */}
        <section className="hs-card-surface p-5 md:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#e8eff7]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#10284b]">
                <Lock className="w-4 h-4 text-[#159768]" />
                <span>Session &amp; Privacy</span>
              </div>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                Zero PIN / OTP Storage
              </span>
            </div>

            <div className="rounded-2xl border border-[#e5ebf2] bg-white p-4 text-xs space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#64748b] font-medium">Authentication</span>
                <strong className="text-[#0c2142] text-right">
                  {user?.isDemoUser
                    ? 'Local Prototype Session'
                    : isFirebaseConfigured
                      ? 'Firebase Auth (hunters-shield)'
                      : 'Local Session'}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#f1f5f9]">
                <span className="text-[#64748b] font-medium">ML Backend API</span>
                <code className="font-mono text-[10.5px] text-[#1769d2] truncate max-w-[230px]">
                  {API_BASE}
                </code>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#f1f5f9]">
                <span className="text-[#64748b] font-medium">Credential Policy</span>
                <strong className="text-[#159768]">Never collects PIN, OTP, or CVV</strong>
              </div>
            </div>

            {resetMessage && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
                {resetMessage}
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              {!user?.isDemoUser && isFirebaseConfigured && user?.email && (
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="flex-1 min-w-[160px] rounded-xl border border-[#dce6f2] bg-white px-4 py-2.5 text-xs font-bold text-[#0c2142] inline-flex items-center justify-center gap-2 hover:border-[#1769d2] hover:text-[#1769d2] transition cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#1769d2]" />
                  <span>Reset Password</span>
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/auth', { replace: true });
                }}
                className="flex-1 min-w-[140px] rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-red-100 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#e8eff7]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#10284b] mb-2.5">
                <Sparkles className="w-4 h-4 text-[#f28a32]" />
                <span>Security Capabilities &amp; Roadmap</span>
              </div>
              <ul className="space-y-2 pl-0 list-none m-0">
                {ROADMAP_MODULES.map((m) => (
                  <li
                    key={m.name}
                    className="flex items-center justify-between gap-3 text-[11px] bg-white border border-[#e5ebf2] rounded-xl px-3.5 py-2.5"
                  >
                    <span className="flex items-center gap-2 text-[#263951] font-medium min-w-0 truncate">
                      <Shield className="w-3.5 h-3.5 text-[#1769d2] flex-none" />
                      <span className="truncate">{m.name}</span>
                    </span>
                    <span
                      className={`text-[10px] font-bold flex-none ${
                        m.status.startsWith('Active') ? 'text-[#159768]' : 'text-[#718096]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[10.5px] text-[#8594a7] leading-relaxed m-0 pt-2 border-t border-[#f1f5f9]">
            Profile preferences apply only to this Hunter&apos;s Shield prototype workspace and
            never modify external banking or UPI accounts.
          </p>
        </section>
      </div>
    </div>
  );
};
