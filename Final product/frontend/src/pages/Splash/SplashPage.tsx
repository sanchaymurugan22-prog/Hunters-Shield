import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ShieldLogo } from '../../components/ShieldLogo';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <main className="hs-onboarding-shell">
      <section className="hs-onboarding-screen hs-splash-bg" aria-label="Hunter's Shield Splash">
        <div className="relative z-10 w-[min(670px,90%)] py-[68px] sm:py-[82px] px-3 sm:px-5">
          <div className="hs-logo-halo">
            <ShieldLogo variant="hero" />
          </div>

          <div className="hs-kicker">Your trusted digital safety companion</div>

          <h1 className="text-[43px] sm:text-[clamp(42px,6vw,68px)] tracking-[-2.8px] leading-[1.02] text-[#10284b] mt-2 mb-[18px] font-extrabold">
            Hunter&apos;s <span className="text-[#1769d2]">Shield</span>
          </h1>

          <p className="text-[15px] sm:text-[18px] leading-[1.7] text-[#61738a] max-w-[500px] mx-auto mb-8">
            A little more confidence with every digital payment. Stay alert, verify every request,
            and keep control in your hands.
          </p>

          <div className="flex justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/language')}
              className="hs-btn-primary inline-flex items-center gap-2"
            >
              <span>Get started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-[42px] sm:mt-[60px] flex items-center justify-center gap-2.5 text-[#8b98a9] text-[11px] tracking-[0.35px]">
            <span className="w-[5px] h-[5px] bg-[#f28a32] rounded-full inline-block" />
            <span>PAUSE &nbsp;·&nbsp; VERIFY &nbsp;·&nbsp; PAY WITH CONFIDENCE</span>
          </div>
        </div>
      </section>
    </main>
  );
};
