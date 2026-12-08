import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Globe, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { ShieldLogo } from '../../components/ShieldLogo';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh w-full flex flex-col bg-white">
      <div className="hs-brand-stripe flex-none" />

      <main className="flex-1 flex w-full">
        <section
          className="hs-onboarding-screen hs-splash-bg px-4 py-6"
          aria-label="Hunter's Shield Splash"
        >
          <div className="relative z-10 w-[min(700px,94%)] mx-auto flex flex-col items-center justify-center hs-animate-enter">
            {/* Top Product Pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[#dce7f5] bg-white/85 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-bold text-[#183b68] shadow-[0_4px_16px_rgba(16,40,75,0.06)] mb-5">
              <Sparkles className="w-3.5 h-3.5 text-[#f28a32]" />
              <span>AI &amp; ML Digital Payment Safety Prototype</span>
            </div>

            {/* Floating Haloed Shield Emblem */}
            <div className="hs-logo-halo hs-animate-float">
              <ShieldLogo variant="hero" />
            </div>

            <div className="hs-kicker">Your trusted digital safety companion</div>

            <h1 className="text-[40px] sm:text-[clamp(46px,5.5vw,68px)] tracking-[-2px] sm:tracking-[-2.8px] leading-[1.02] text-[#0c2142] mt-2 mb-3.5 font-extrabold">
              Hunter&apos;s{' '}
              <span className="bg-gradient-to-r from-[#1769d2] via-[#1b7ee0] to-[#159768] bg-clip-text text-transparent">
                Shield
              </span>
            </h1>

            <p className="text-[14.5px] sm:text-[17px] leading-[1.65] text-[#52657c] max-w-[500px] mx-auto mb-6 sm:mb-7">
              A little more confidence with every digital payment. Stay alert, verify every
              request, and keep control in your hands.
            </p>

            <div className="flex justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => navigate('/language')}
                className="hs-btn-primary inline-flex items-center gap-2.5 text-[14.5px] px-7 py-3.5"
              >
                <span>Get started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Trust Highlights */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-[#e2ebf5] px-3 py-1 text-[11px] font-semibold text-[#394a60] shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1769d2]" />
                Dual V3 Risk Engine
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-[#e2ebf5] px-3 py-1 text-[11px] font-semibold text-[#394a60] shadow-xs">
                <Globe className="w-3.5 h-3.5 text-[#f28a32]" />
                10 Indian Languages
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-[#e2ebf5] px-3 py-1 text-[11px] font-semibold text-[#394a60] shadow-xs">
                <LockKeyhole className="w-3.5 h-3.5 text-[#159768]" />
                Zero PIN / OTP Storage
              </span>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2.5 text-[#7f8ea1] text-[11px] font-semibold tracking-[0.6px]">
              <span className="w-[6px] h-[6px] bg-[#f28a32] rounded-full inline-block" />
              <span>PAUSE &nbsp;·&nbsp; VERIFY &nbsp;·&nbsp; PAY WITH CONFIDENCE</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
