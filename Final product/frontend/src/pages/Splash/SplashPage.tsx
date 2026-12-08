import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ShieldLogo } from '../../components/ShieldLogo';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <main className="hs-onboarding-shell">
      <section className="hs-onboarding-screen hs-splash-bg" aria-label="Hunter's Shield Splash">
        <div className="relative z-10 w-[min(670px,92%)] py-6 sm:py-8 px-4 sm:px-6 flex flex-col items-center justify-center">
          <div className="hs-logo-halo">
            <ShieldLogo variant="hero" />
          </div>

          <div className="hs-kicker">Your trusted digital safety companion</div>

          <h1 className="text-[38px] sm:text-[clamp(42px,5vw,64px)] tracking-[-2.2px] sm:tracking-[-2.8px] leading-[1.03] text-[#10284b] mt-2 mb-3.5 font-extrabold">
            Hunter&apos;s <span className="text-[#1769d2]">Shield</span>
          </h1>

          <p className="text-[14px] sm:text-[17px] leading-[1.65] text-[#61738a] max-w-[490px] mx-auto mb-6 sm:mb-7">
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

          <div className="mt-6 sm:mt-9 flex items-center justify-center gap-2.5 text-[#8b98a9] text-[11px] tracking-[0.35px]">
            <span className="w-[5px] h-[5px] bg-[#f28a32] rounded-full inline-block" />
            <span>PAUSE &nbsp;·&nbsp; VERIFY &nbsp;·&nbsp; PAY WITH CONFIDENCE</span>
          </div>
        </div>
      </section>
    </main>
  );
};
