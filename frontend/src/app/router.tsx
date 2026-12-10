import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppShell } from './layouts/AppShell'
import { ConsoleLayout } from './layouts/ConsoleLayout'
import { FocusLayout } from './layouts/FocusLayout'
import { OnboardingLayout } from './layouts/OnboardingLayout'
import { RootLayout } from './layouts/RootLayout'
import { NotFoundPage } from './NotFoundPage'
import { SCREENS, type ScreenLayout } from './screens'

/** Screens that are already built. Everything else shows a placeholder until its step. */
const BUILT: Record<string, RouteObject['lazy']> = {
  systemCheck: async () => ({
    Component: (await import('../features/system/SystemCheckPage')).SystemCheckPage,
  }),
}

const placeholder: RouteObject['lazy'] = async () => ({
  Component: (await import('../features/placeholder/PlaceholderPage')).PlaceholderPage,
})

function routesFor(layout: ScreenLayout): RouteObject[] {
  return SCREENS.filter((s) => s.layout === layout).map((screen) => ({
    path: screen.path,
    handle: { screen },
    lazy: BUILT[screen.id] ?? placeholder,
  }))
}

export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    children: [
      { Component: AppShell, children: routesFor('app') },
      { Component: OnboardingLayout, children: routesFor('onboarding') },
      { Component: FocusLayout, children: routesFor('focus') },
      { Component: ConsoleLayout, children: routesFor('console') },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

export const router = createBrowserRouter(routes)
