import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import bn from './locales/bn.json'
import en from './locales/en.json'
import hi from './locales/hi.json'
import kn from './locales/kn.json'
import ml from './locales/ml.json'
import mr from './locales/mr.json'
import ta from './locales/ta.json'
import te from './locales/te.json'

/** The 8 launch languages. Missing keys fall back to English. */
export const SUPPORTED_LANGUAGES = ['en', 'ta', 'hi', 'te', 'kn', 'ml', 'bn', 'mr'] as const
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ta: { translation: ta },
      hi: { translation: hi },
      te: { translation: te },
      kn: { translation: kn },
      ml: { translation: ml },
      bn: { translation: bn },
      mr: { translation: mr },
    },
    supportedLngs: SUPPORTED_LANGUAGES,
    fallbackLng: 'en',
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'hs.language',
      caches: ['localStorage'],
    },
  })

export default i18n
