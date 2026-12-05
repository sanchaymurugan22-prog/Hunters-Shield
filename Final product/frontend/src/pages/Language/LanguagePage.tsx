import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const LanguagePage: React.FC = () => {
  const navigate = useNavigate();
  const { language, languageOption, setLanguage, supportedLanguages } = useLanguage();

  return (
    <main className="hs-onboarding-shell">
      <section className="hs-onboarding-screen" aria-label="Choose Language">
        <div className="hs-language-bg">
          <div className="text-center mb-8 sm:mb-[34px]">
            <div className="hs-kicker">A safer experience, in your language</div>
            <h2 className="text-[30px] sm:text-[38px] tracking-[-1.2px] text-[#10284b] mt-3 mb-2.5 font-bold">
              Choose your language
            </h2>
            <p className="text-[14px] text-[#718096] leading-[1.65] m-0">
              Select the language you&apos;re most comfortable with.
              <br />
              You can update your preference anytime.
            </p>
          </div>

          <div className="w-[min(850px,100%)] grid grid-cols-1 min-[381px]:grid-cols-2 gap-[9px] sm:gap-[13px]">
            {supportedLanguages.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={isSelected}
                  className={`hs-lang-card ${isSelected ? 'selected' : ''}`}
                >
                  <span className="w-[34px] h-[34px] sm:w-[42px] sm:h-[42px] rounded-xl grid place-items-center bg-[#f1f6fd] text-[#183b68] text-[15px] sm:text-[18px] font-bold flex-none">
                    {lang.symbol}
                  </span>
                  <span className="flex-1 min-w-0">
                    <strong className="block text-[12px] sm:text-[14px] text-[#21334c] mb-1 truncate">
                      {lang.nativeName}
                    </strong>
                    <small className="text-[10px] sm:text-[11px] text-[#8290a2] block">
                      {lang.englishName}
                    </small>
                  </span>
                  <span
                    className={`w-[19px] h-[19px] rounded-full flex-none grid place-items-center border-[1.5px] ${
                      isSelected
                        ? 'border-[#1769d2] bg-[#1769d2] text-white'
                        : 'border-[#cbd5e1] bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="w-[min(850px,100%)] flex items-center justify-between gap-2.5 mt-[26px] flex-wrap">
            <div className="text-[12px] text-[#7b899b]">
              Your language:{' '}
              <strong className="text-[#10284b]">{languageOption.englishName}</strong>
            </div>
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="hs-btn-primary inline-flex items-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
