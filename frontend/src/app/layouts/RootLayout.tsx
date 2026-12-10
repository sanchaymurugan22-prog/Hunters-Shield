import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, ScrollRestoration, useMatches } from 'react-router'
import { UpdatePrompt } from '../../components/shell/UpdatePrompt'
import type { Screen } from '../screens'

/** Wraps every screen: page title, page language, scroll position, update prompt. */
export function RootLayout() {
  const { t, i18n } = useTranslation()
  const matches = useMatches()
  const screen = (matches.at(-1)?.handle as { screen?: Screen } | undefined)?.screen

  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage ?? 'en'
  }, [i18n.resolvedLanguage])

  useEffect(() => {
    document.title = screen ? `${screen.title} · ${t('app.name')}` : t('app.name')
  }, [screen, t])

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-white px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('shell.skipToContent')}
      </a>
      <Outlet />
      <UpdatePrompt />
      <ScrollRestoration />
    </>
  )
}
