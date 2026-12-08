import React, { createContext, useContext, useEffect, useState } from 'react';
import type { LanguageCode, LanguageOption } from '../types';
import { getLanguageOption, SUPPORTED_LANGUAGES } from '../utils/languages';

const STORAGE_KEY = 'hs_selected_language';
const EXPLICIT_CHOICE_KEY = 'hs_language_explicitly_chosen';

interface LanguageContextValue {
  language: LanguageCode;
  languageOption: LanguageOption;
  setLanguage: (code: LanguageCode, markExplicit?: boolean) => void;
  wasExplicitlyChosen: () => boolean;
  supportedLanguages: LanguageOption[];
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        return saved as LanguageCode;
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
    return 'en';
  });

  const setLanguage = (code: LanguageCode, markExplicit = true) => {
    setLanguageState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
      if (markExplicit) {
        sessionStorage.setItem(EXPLICIT_CHOICE_KEY, 'true');
      }
    } catch {
      // Ignore storage errors
    }
  };

  const wasExplicitlyChosen = (): boolean => {
    try {
      return sessionStorage.getItem(EXPLICIT_CHOICE_KEY) === 'true';
    } catch {
      return false;
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        languageOption: getLanguageOption(language),
        setLanguage,
        wasExplicitlyChosen,
        supportedLanguages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
