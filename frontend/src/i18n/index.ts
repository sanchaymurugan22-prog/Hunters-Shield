import i18n, { type BackendModule } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'

/** The 8 launch languages. Staff screens (Bank Control Room, demo panel, system check) stay in English. */
export const SUPPORTED_LANGUAGES = ['en', 'ta', 'hi', 'te', 'kn', 'ml', 'bn', 'mr'] as const
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]

/** Each language is its own small download, fetched when it is chosen. English is built in. */
const files = import.meta.glob<{ default: Record<string, unknown> }>(['./locales/*.json', '!./locales/en.json'])
const languageFiles: BackendModule = {
  type: 'backend',
  init: () => {},
  read(language, _namespace, done) {
    const load = files[`./locales/${language}.json`]
    if (!load) return done(null, {})
    load().then(
      (m) => done(null, m.default),
      (e: Error) => done(e, null),
    )
  },
}

/** Resolves when the saved language is ready, so the first screen never flashes in English. */
export const i18nReady = i18n
  .use(languageFiles)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en } },
    partialBundledLanguages: true,
    react: { useSuspense: false },
    load: 'languageOnly',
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
