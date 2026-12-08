import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Globe, ShieldCheck } from 'lucide-react';
import { ShieldLogo } from '../../components/ShieldLogo';
import { useLanguage } from '../../context/LanguageContext';

const SYMBOL_TONES = [
  'bg-gradient-to-br from-[#fff5eb] to-[#ffe8d1] text-[#c76a14] border border-[#f8d7b8]',
  'bg-gradient-to-br from-[#eef5ff] to-[#dceaff] text-[#1769d2] border border-[#c8defd]',
  'bg-gradient-to-br from-[#eaf9f2] to-[#d5f3e4] text-[#11845a] border border-[#bde9d3]',
];

export const LanguagePage: React.FC = () => {
  const navigate = useNavigate();
  const { language, languageOption, setLanguage, supportedLanguages } = useLanguage();

  const englishLang = supportedLanguages[0];
  const regionalLanguages = supportedLanguages.slice(1);
  const isEnglishSelected = language === englishLang.code;

  return (
    <div className="min-h-dvh w-full flex flex-col bg-white">
      <div className="hs-brand-stripe flex-none" />

      <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-[0.40fr_0.60fr]">
        {/* Left Obsidian-Navy Brand Panel */}
        <aside className="hs-auth-visual hidden md:flex">
          <div className="relative z-10 flex items-center gap-3 font-extrabold tracking-[1.2px] text-[14px]">
            <ShieldLogo variant="sidebar" className="w-[36px] h-[42px]" />
            <span>
              HUNTER&apos;S <em className="not-italic text-[#ffad62]">SHIELD</em>
            </span>
          </div>

          <div className="relative z-10 max-w-[400px] my-6 space-y-5 hs-animate-enter">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f28a32]/25 to-[#f28a32]/10 border border-[#f28a32]/35 text-[#ffad62] grid place-items-center shadow-[0_12px_28px_rgba(0,0,0,0.22)]">
              <Globe className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-[34px] lg:text-[40px] leading-[1.12] tracking-[-1px] text-white font-extrabold m-0">
                {languageOption.chooseHeading}
              </h2>
              <p className="text-[#d4e4f7] text-[13.5px] leading-[1.7] mt-3 mb-0">
                The entire experience and safety explanations adapt to your chosen language. You can
                update your preference anytime in Settings.
              </p>
            </div>

            <div className="rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-md p-4 flex items-start gap-3 shadow-[0_12px_28px_rgba(0,0,0,0.16)]">
              <ShieldCheck className="w-5 h-5 text-[#ffad62] flex-none mt-0.5" />
              <p className="text-[12.5px] leading-[1.6] text-[#eaf2fb] m-0">
                Understand scam alerts, suspicious QR requests, and payment risk warnings clearly in
                your preferred Indian language.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="rounded-full bg-white/[0.08] border border-white/15 px-3 py-1 text-[10.5px] font-semibold text-[#d5e7f7]">
                10 Indian Languages
              </span>
              <span className="rounded-full bg-white/[0.08] border border-white/15 px-3 py-1 text-[10.5px] font-semibold text-[#d5e7f7]">
                Saved to Profile
              </span>
            </div>
          </div>

          <div className="relative z-10 text-[#c8d9eb] text-[11px] flex items-center gap-2.5">
            <span className="w-[7px] h-[7px] bg-[#55d39a] rounded-full shadow-[0_0_0_4px_rgba(85,211,154,0.16)]" />
            <span>PAUSE · VERIFY · PAY WITH CONFIDENCE</span>
          </div>
        </aside>

        {/* Right Clean Architectural Grid Panel */}
        <main className="hs-grid-canvas flex flex-col justify-center px-5 py-6 sm:px-10 lg:px-14 min-w-0">
          <div className="w-full max-w-[760px] mx-auto hs-animate-enter">
            <div className="mb-5">
              <div className="inline-flex items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#f28a32]" />
                  <span className="w-2 h-2 rounded-full bg-[#1769d2]" />
                  <span className="w-2 h-2 rounded-full bg-[#159768]" />
                </span>
                <span className="text-[10.5px] font-extrabold uppercase tracking-[2.2px] text-[#1769d2]">
                  Language
                </span>
              </div>
              <h1 className="text-[28px] sm:text-[36px] tracking-[-1.2px] text-[#0c2142] m-0 font-extrabold">
                Choose your language
              </h1>
              <p className="text-[12.5px] text-[#64748b] mt-1 mb-0 md:hidden">
                Select your preferred language. You can update it anytime in Settings.
              </p>
            </div>

            {/* Featured Full-Width English Card */}
            <button
              type="button"
              onClick={() => setLanguage(englishLang.code, true)}
              aria-pressed={isEnglishSelected}
              className={`w-full flex items-center gap-4 text-left px-4 py-3.5 rounded-2xl border transition mb-3.5 cursor-pointer ${
                isEnglishSelected
                  ? 'border-[#1769d2] bg-gradient-to-r from-[#f2f7ff] via-white to-[#eefaf5] shadow-[0_0_0_3px_rgba(23,105,210,0.10),0_14px_28px_-6px_rgba(23,105,210,0.14)]'
                  : 'border-[#e2e8f0] bg-white/95 hover:border-[#a8c8ee] shadow-[0_8px_22px_rgba(16,40,75,0.05)]'
              }`}
            >
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#fff5eb] to-[#ffe8d1] border border-[#f8d7b8] text-[#c76a14] font-extrabold text-[16px] grid place-items-center flex-none">
                {englishLang.symbol}
              </span>
              <span className="flex-1 min-w-0">
                <strong className="block text-[15.5px] text-[#0c2142] font-bold">
                  {englishLang.nativeName}
                </strong>
                <small className="block text-[11.5px] text-[#64748b] truncate">
                  Hello · नमस्ते · வணக்கம் · নমস্কার
                </small>
              </span>
              <span
                className={`w-5 h-5 rounded-full grid place-items-center flex-none border-[1.5px] transition ${
                  isEnglishSelected
                    ? 'border-[#159768] bg-[#159768] text-white shadow-[0_0_0_3px_rgba(21,151,104,0.15)]'
                    : 'border-[#cbd5e1] bg-white'
                }`}
              >
                {isEnglishSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
            </button>

            {/* 3x3 Grid of 9 Indian Regional Languages */}
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {regionalLanguages.map((lang, idx) => {
                const isSelected = language === lang.code;
                const badgeTone = SYMBOL_TONES[idx % SYMBOL_TONES.length];
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code, true)}
                    aria-pressed={isSelected}
                    className={`w-full min-w-0 flex items-center gap-3 text-left px-3.5 py-3 rounded-[15px] border transition cursor-pointer ${
                      isSelected
                        ? 'border-[#1769d2] bg-gradient-to-br from-[#f2f7ff] to-white shadow-[0_0_0_3px_rgba(23,105,210,0.10),0_12px_24px_-6px_rgba(23,105,210,0.12)]'
                        : 'border-[#e2e8f0] bg-white/95 hover:border-[#a8c8ee] hover:-translate-y-0.5 shadow-[0_6px_18px_rgba(16,40,75,0.04)]'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl grid place-items-center text-[15px] font-bold flex-none ${badgeTone}`}
                    >
                      {lang.symbol}
                    </span>
                    <span className="flex-1 min-w-0">
                      <strong className="block text-[13.5px] text-[#0c2142] font-bold truncate">
                        {lang.nativeName}
                      </strong>
                      <small className="block text-[10.5px] text-[#7c8a9d] truncate">
                        {lang.englishName}
                      </small>
                    </span>
                    <span
                      className={`w-[18px] h-[18px] rounded-full grid place-items-center flex-none border-[1.5px] transition ${
                        isSelected
                          ? 'border-[#159768] bg-[#159768] text-white'
                          : 'border-[#cbd5e1] bg-transparent'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Selection & Full-Width Continue CTA */}
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/auth')}
                className="w-full h-[52px] rounded-[14px] border-0 bg-gradient-to-r from-[#0c2142] via-[#154580] to-[#1769d2] text-white text-[13px] font-extrabold uppercase tracking-[1.4px] inline-flex items-center justify-center gap-2 shadow-[0_14px_30px_-6px_rgba(16,40,75,0.32),inset_0_1px_0_rgba(255,255,255,0.22)] hover:-translate-y-0.5 transition cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center text-[11.5px] text-[#64748b]">
                Your language:{' '}
                <strong className="text-[#0c2142]">{languageOption.englishName}</strong> (
                {languageOption.nativeName})
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
