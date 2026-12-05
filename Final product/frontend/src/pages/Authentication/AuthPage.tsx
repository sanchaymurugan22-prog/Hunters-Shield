import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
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
    <main className="hs-onboarding-shell">
      <section className="hs-onboarding-screen" aria-label="Authentication">
        <div className="w-full grid grid-cols-1 md:grid-cols-[0.88fr_1.12fr] min-h-[700px]">
          <aside className="hs-auth-visual hidden md:flex">
            <div className="relative z-10 flex items-center gap-3 font-extrabold tracking-[1.1px] text-[13px]">
              <ShieldLogo variant="sidebar" className="w-[37px] h-[42px]" />
              <span>HUNTER&apos;S SHIELD</span>
            </div>

            <div className="relative z-10 max-w-[390px]">
              <div className="hs-kicker !text-[#a8e7cf]">Digital safety, made simpler</div>
              <h2 className="text-[40px] lg:text-[43px] leading-[1.12] tracking-[-1.7px] mt-[15px] mb-[18px] font-bold">
                Stay one step ahead of digital scams.
              </h2>
              <p className="text-[#d5e4f5] text-[14px] leading-[1.8] max-w-[350px] m-0">
                Understand suspicious payment requests, get clear safety guidance, and make
                informed decisions before you pay.
              </p>
            </div>

            <div className="relative z-10 text-[#c8d9eb] text-[11px] flex items-center gap-2.5">
              <span className="w-[7px] h-[7px] bg-[#55d39a] rounded-full shadow-[0_0_0_4px_rgba(85,211,154,0.13)]" />
              <span>
                Your safety. Your choice. Your control · Language: {languageOption.englishName}
              </span>
            </div>
          </aside>

          <div className="flex items-center justify-center px-6 py-11 sm:px-[8%] sm:py-[52px] bg-[radial-gradient(ellipse_at_100%_0%,rgba(23,105,210,0.065),transparent_36%),radial-gradient(ellipse_at_0%_100%,rgba(21,151,104,0.055),transparent_34%),linear-gradient(135deg,#fff,#f9fbff)]">
            <div className="w-[min(430px,100%)]">
              <div className="mb-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="hs-kicker !text-[#1769d2]">Welcome to Hunter&apos;s Shield</div>
                  <button
                    type="button"
                    onClick={() => navigate('/language')}
                    className="text-[11px] font-bold text-[#1769d2] hover:underline"
                  >
                    {languageOption.nativeName}
                  </button>
                </div>
                <h2 className="text-[29px] sm:text-[32px] tracking-[-1.1px] text-[#10284b] mt-2.5 mb-2 font-bold">
                  {isSignup ? 'Create your account' : 'Welcome back'}
                </h2>
                <p className="text-[13px] leading-[1.6] text-[#718096] m-0">
                  {isSignup
                    ? 'A few details to get your safety space ready.'
                    : 'Sign in with your email and password or Google account to continue.'}
                </p>
              </div>

              <div className="grid grid-cols-2 bg-[#f1f4f8] rounded-xl p-1 mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`border-0 rounded-[9px] py-[11px] text-[12px] font-extrabold cursor-pointer transition ${
                    !isSignup
                      ? 'bg-white text-[#1769d2] shadow-[0_2px_9px_rgba(21,44,74,0.08)]'
                      : 'bg-transparent text-[#78869a]'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`border-0 rounded-[9px] py-[11px] text-[12px] font-extrabold cursor-pointer transition ${
                    isSignup
                      ? 'bg-white text-[#1769d2] shadow-[0_2px_9px_rgba(21,44,74,0.08)]'
                      : 'bg-transparent text-[#78869a]'
                  }`}
                >
                  Create account
                </button>
              </div>

              {!isFirebaseConfigured && (
                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 flex-none mt-0.5" />
                  <div>
                    <strong>Firebase Web SDK keys not set in frontend/.env.</strong> Add your{' '}
                    <code className="font-mono">VITE_FIREBASE_*</code> config for{' '}
                    <code className="font-mono">hunters-shield</code>, or test locally in Prototype
                    Mode below.
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12px] text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 flex-none mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12px] text-emerald-800 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
                  <span>{infoMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                {isSignup && (
                  <div className="mb-4">
                    <label
                      htmlFor="fullName"
                      className="block text-[#394a60] text-[12px] font-bold mb-2"
                    >
                      Full name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      className="w-full h-[49px] border border-[#dfe6ee] rounded-[11px] px-3.5 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#75a9e6] focus:shadow-[0_0_0_3px_#edf5ff]"
                    />
                  </div>
                )}

                <div className="mb-4">
                  <label htmlFor="email" className="block text-[#394a60] text-[12px] font-bold mb-2">
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    autoComplete="email"
                    required
                    className="w-full h-[49px] border border-[#dfe6ee] rounded-[11px] px-3.5 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#75a9e6] focus:shadow-[0_0_0_3px_#edf5ff]"
                  />
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="password"
                    className="block text-[#394a60] text-[12px] font-bold mb-2"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete={isSignup ? 'new-password' : 'current-password'}
                      required
                      className="w-full h-[49px] border border-[#dfe6ee] rounded-[11px] pl-3.5 pr-11 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#75a9e6] focus:shadow-[0_0_0_3px_#edf5ff]"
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
                  <div className="mb-4">
                    <label
                      htmlFor="confirmPassword"
                      className="block text-[#394a60] text-[12px] font-bold mb-2"
                    >
                      Confirm password
                    </label>
                    <input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="w-full h-[49px] border border-[#dfe6ee] rounded-[11px] px-3.5 text-[#17263c] text-[13px] bg-white outline-none transition focus:border-[#75a9e6] focus:shadow-[0_0_0_3px_#edf5ff]"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between mt-1 mb-[21px] text-[11px] text-[#718096]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-[#1769d2]"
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
                  className="hs-btn-primary w-full h-[50px] flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isSignup ? 'Creating account...' : 'Signing in...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isSignup ? 'Create account' : 'Log in securely'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="relative my-4 flex items-center justify-center">
                <span className="h-px w-full bg-[#e5ebf2]" />
                <span className="bg-[#fcfdff] px-3 text-[11px] font-semibold text-[#8a97a7]">
                  or
                </span>
                <span className="h-px w-full bg-[#e5ebf2]" />
              </div>

              <button
                type="button"
                disabled={submitting || !isFirebaseConfigured}
                onClick={handleGoogleSignIn}
                className="w-full h-[47px] rounded-[12px] border border-[#dfe6ee] bg-white text-[#17263c] text-[13px] font-bold flex items-center justify-center gap-2.5 hover:bg-[#f8fbff] disabled:opacity-55 disabled:cursor-not-allowed transition"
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

              {!isFirebaseConfigured && isDevDemoAuthAllowed && (
                <button
                  type="button"
                  onClick={handleLocalPrototypeContinue}
                  className="mt-3 w-full h-[46px] rounded-[13px] border border-[#d8e3ef] bg-white text-[#10284b] text-[13px] font-bold hover:shadow-[0_8px_20px_rgba(22,43,73,0.07)] transition"
                >
                  Continue in Local Prototype Mode (No Firebase)
                </button>
              )}

              <p className="text-[10px] leading-[1.65] text-[#97a2b1] text-center mt-[17px] mb-0">
                By continuing, you agree to Hunter&apos;s Shield prototype safety terms. Never
                submit real banking credentials.
              </p>

              <div className="flex justify-center items-center gap-2 mt-[22px] text-[11px] text-[#78879a]">
                <b className="text-[#159768] text-[14px]">✦</b>
                <span>Never share your UPI PIN or OTP with anyone.</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
