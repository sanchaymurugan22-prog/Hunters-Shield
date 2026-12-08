import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ShieldLogo } from '../../components/ShieldLogo';
import { mapFirebaseError, useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    login,
    signup,
    loginWithGoogle,
    sendPasswordReset,
    enterLocalDemoMode,
    isFirebaseConfigured,
    isDevDemoAuthAllowed,
  } = useAuth();
  const { languageOption } = useLanguage();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const validateForm = (): string | null => {
    if (isSignup && fullName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (isSignup && password !== confirmPassword) {
      return 'Passwords do not match. Please re-enter.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await signup(fullName, email, password, rememberMe);
      } else {
        await login(email, password, rememberMe);
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(rememberMe);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address first so we can send a reset link.');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(`Password reset email sent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setErrorMsg(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLocalPrototypeContinue = () => {
    enterLocalDemoMode(fullName || 'Prototype User', email || 'demo@huntersshield.local');
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-dvh w-full flex flex-col bg-white">
      <div className="hs-brand-stripe flex-none" />

      <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-[0.40fr_0.60fr]">
        {/* Left Obsidian-Navy Hero Panel */}
        <aside className="hs-auth-visual hidden md:flex">
          <div className="relative z-10 flex items-center gap-3 font-extrabold tracking-[1.2px] text-[14px]">
            <ShieldLogo variant="sidebar" className="w-[36px] h-[42px]" />
            <span>
              HUNTER&apos;S <em className="not-italic text-[#ffad62]">SHIELD</em>
            </span>
          </div>

          <div className="relative z-10 max-w-[400px] my-4 hs-animate-enter">
            <div className="text-[11px] font-extrabold uppercase tracking-[2.4px] text-[#ffad62] mb-2.5">
              Welcome
            </div>
            <h2 className="text-[36px] lg:text-[45px] leading-[1.03] tracking-[-1.2px] font-black uppercase m-0">
              <span className="block text-white">Stay one</span>
              <span className="block text-white">step ahead</span>
              <span className="block text-[#ffad62]">of digital</span>
              <span className="block text-[#38d399]">scams.</span>
            </h2>

            <ul className="mt-5 space-y-2.5 pl-0 list-none m-0 text-[13px] text-[#dce8f5]">
              <li className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#f28a32] flex-none" />
                <span>Assess suspicious calls, messages, and QR requests</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-white flex-none" />
                <span>Dual V3 ML fraud insights before you approve a payment</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#38d399] flex-none" />
                <span>Safety guidance tailored in 10 Indian languages</span>
              </li>
            </ul>

            {/* Frosted Security Telemetry Card */}
            <div className="mt-6 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-md p-3.5 flex items-center justify-between gap-3 shadow-[0_14px_32px_rgba(0,0,0,0.18)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#159768]/25 border border-[#38d399]/35 text-[#38d399] grid place-items-center flex-none">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <strong className="block text-[12px] text-white truncate">
                    V3 Protection Console
                  </strong>
                  <small className="block text-[10.5px] text-[#c5d8eb] truncate">
                    Scam Exposure + Fraud Risk Scoring
                  </small>
                </div>
              </div>
              <span className="rounded-full bg-[#38d399]/20 border border-[#38d399]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#9ff3d1] flex-none">
                Ready
              </span>
            </div>
          </div>

          <div className="relative z-10 text-[#c8d9eb] text-[11px] flex items-center gap-2.5">
            <span className="w-[7px] h-[7px] bg-[#55d39a] rounded-full shadow-[0_0_0_4px_rgba(85,211,154,0.16)]" />
            <span>Your safety. Your choice. Your control.</span>
          </div>
        </aside>

        {/* Right Subtle Grid Canvas with Floating Elevated Card */}
        <main className="hs-grid-canvas relative flex flex-col items-center justify-center px-4 py-6 sm:px-8 min-w-0">
          {/* Top-right Language Switcher Pill */}
          <div className="w-full max-w-[450px] md:max-w-none flex items-center justify-between md:justify-end mb-4 md:mb-0 md:absolute md:top-5 md:right-7">
            <div className="flex items-center gap-2 md:hidden text-[#10284b] text-[12px] font-black tracking-[1px]">
              <ShieldLogo variant="mobile" className="w-[28px] h-[32px]" />
              <span>
                HUNTER&apos;S <em className="not-italic text-[#f28a32]">SHIELD</em>
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/language')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dce6f2] bg-white/95 backdrop-blur-sm px-3.5 py-1.5 text-[12px] font-bold text-[#0c2142] shadow-[0_6px_18px_rgba(16,40,75,0.07)] hover:border-[#9dc0ea] transition cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#f28a32]" />
              <span>{languageOption.englishName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#64748b]" />
            </button>
          </div>

          {/* Floating Glass-Elevated Auth Card */}
          <div className="w-full max-w-[445px] rounded-[24px] bg-white/95 backdrop-blur-md border border-[#e2ebf5] shadow-[0_28px_72px_-12px_rgba(12,33,66,0.14),inset_0_1px_0_#ffffff] p-6 sm:p-7 hs-animate-enter">
            {/* Segmented Pill Tabs */}
            <div className="grid grid-cols-2 bg-[#f1f4f9] rounded-xl p-1 mb-5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`border-0 rounded-[9px] py-2.5 text-[11.5px] font-extrabold uppercase tracking-[0.9px] cursor-pointer transition ${
                  !isSignup
                    ? 'bg-gradient-to-r from-[#0c2142] to-[#174b8c] text-white shadow-[0_6px_14px_rgba(16,40,75,0.24)]'
                    : 'bg-transparent text-[#64748b] hover:text-[#0c2142]'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`border-0 rounded-[9px] py-2.5 text-[11.5px] font-extrabold uppercase tracking-[0.9px] cursor-pointer transition ${
                  isSignup
                    ? 'bg-gradient-to-r from-[#0c2142] to-[#174b8c] text-white shadow-[0_6px_14px_rgba(16,40,75,0.24)]'
                    : 'bg-transparent text-[#64748b] hover:text-[#0c2142]'
                }`}
              >
                Sign up
              </button>
            </div>

            <div className="mb-4">
              <h1 className="text-[25px] sm:text-[27px] tracking-[-0.9px] text-[#0c2142] m-0 font-extrabold">
                {isSignup ? 'Create your account' : 'Welcome back'}
              </h1>
              <p className="text-[12.5px] text-[#64748b] mt-1 mb-0">
                {isSignup
                  ? 'Set up your personal digital payment safety space.'
                  : 'Sign in securely to protect every digital payment.'}
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600 flex-none mt-0.5" />
                <div>
                  <strong>Firebase keys not set in frontend/.env.</strong> Use Local Prototype Mode
                  below or add your <code className="font-mono">VITE_FIREBASE_*</code> keys.
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-none mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={submitting || !isFirebaseConfigured}
              onClick={handleGoogleSignIn}
              className="w-full h-[45px] rounded-[12px] border border-[#dce4ef] bg-white text-[#0c2142] text-[13px] font-bold flex items-center justify-center gap-2.5 shadow-[0_2px_8px_rgba(16,40,75,0.03)] hover:bg-[#f8fbff] hover:border-[#9dc0ea] disabled:opacity-55 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.3 8.9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.7c-.2-.8-.4-1.7-.4-2.7s.2-1.9.4-2.7L1.6 6.4C.6 8.2 0 10.1 0 12s.6 3.8 1.6 5.6l3.7-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.4 7.4 23 12 23z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative my-3.5 flex items-center justify-center">
              <span className="h-px w-full bg-[#e8edf4]" />
              <span className="bg-white px-3 text-[11px] font-medium text-[#8a97a7] whitespace-nowrap">
                or with email
              </span>
              <span className="h-px w-full bg-[#e8edf4]" />
            </div>

            <form onSubmit={handleSubmit} noValidate>
              {isSignup && (
                <div className="mb-3">
                  <label
                    htmlFor="fullName"
                    className="block text-[#334155] text-[11.5px] font-bold mb-1"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8b98a9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      autoComplete="name"
                      className="w-full h-[44px] border border-[#dce4ef] rounded-[11px] pl-10 pr-3.5 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#1769d2] focus:shadow-[0_0_0_3px_#edf5ff]"
                    />
                  </div>
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="email" className="block text-[#334155] text-[11.5px] font-bold mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#8b98a9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    className="w-full h-[44px] border border-[#dce4ef] rounded-[11px] pl-10 pr-3.5 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#1769d2] focus:shadow-[0_0_0_3px_#edf5ff]"
                  />
                </div>
              </div>

              <div className="mb-2.5">
                <label
                  htmlFor="password"
                  className="block text-[#334155] text-[11.5px] font-bold mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8b98a9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    required
                    className="w-full h-[44px] border border-[#dce4ef] rounded-[11px] pl-10 pr-10 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#1769d2] focus:shadow-[0_0_0_3px_#edf5ff]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#718096] hover:text-[#10284b]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSignup && (
                <div className="mb-3">
                  <label
                    htmlFor="confirmPassword"
                    className="block text-[#334155] text-[11.5px] font-bold mb-1"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8b98a9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="w-full h-[44px] border border-[#dce4ef] rounded-[11px] pl-10 pr-3.5 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#1769d2] focus:shadow-[0_0_0_3px_#edf5ff]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-1 mb-4 text-[11.5px] text-[#64748b]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#10284b]"
                  />
                  <span>Remember me</span>
                </label>
                {!isSignup && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[#1769d2] font-bold hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || !isFirebaseConfigured}
                className="w-full h-[48px] rounded-[12px] border-0 bg-gradient-to-r from-[#0c2142] via-[#154580] to-[#1769d2] text-white text-[12.5px] font-extrabold uppercase tracking-[1.1px] flex items-center justify-center gap-2 shadow-[0_14px_28px_-6px_rgba(16,40,75,0.32),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isSignup ? 'Creating account...' : 'Signing in...'}</span>
                  </>
                ) : (
                  <span>{isSignup ? 'Create account' : 'Log in'}</span>
                )}
              </button>
            </form>

            {!isFirebaseConfigured && isDevDemoAuthAllowed && (
              <button
                type="button"
                onClick={handleLocalPrototypeContinue}
                className="mt-2.5 w-full h-[42px] rounded-[11px] border border-[#d8e3ef] bg-[#f8fbff] text-[#10284b] text-[12px] font-bold hover:border-[#1769d2] transition cursor-pointer"
              >
                Continue in Local Prototype Mode (No Firebase)
              </button>
            )}

            <div className="flex justify-center items-center gap-1.5 mt-4 text-[11px] text-[#64748b]">
              <b className="text-[#159768] text-[13px]">✦</b>
              <span>Never share your UPI PIN or OTP with anyone.</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
