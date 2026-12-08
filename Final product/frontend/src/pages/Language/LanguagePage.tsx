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
          <div className="text-center mb-4 sm:mb-5">
            <div className="hs-kicker">A safer experience, in your language</div>
            <h2 className="text-[24px] sm:text-[32px] tracking-[-1.1px] text-[#10284b] mt-1.5 mb-1 font-bold">
              Choose your language
            </h2>
            <p className="text-[12.5px] sm:text-[13px] text-[#718096] leading-[1.5] m-0">
              Select the language you&apos;re most comfortable with. You can update your preference
              anytime.
            </p>
          </div>

          <div className="w-full max-w-[850px] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {supportedLanguages.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code, true)}
                  aria-pressed={isSelected}
                  className={`hs-lang-card ${isSelected ? 'selected' : ''}`}
                >
                  <span className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-xl grid place-items-center bg-[#f1f6fd] text-[#183b68] text-[15px] sm:text-[17px] font-bold flex-none">
                    {lang.symbol}
                  </span>
                  <span className="flex-1 min-w-0">
                    <strong className="block text-[12px] sm:text-[13.5px] text-[#21334c] mb-0.5 truncate">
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

          <div className="w-full max-w-[850px] flex items-center justify-between gap-2.5 mt-4 sm:mt-5 flex-wrap">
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
