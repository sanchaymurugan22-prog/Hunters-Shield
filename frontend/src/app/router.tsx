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
  home: async () => ({ Component: (await import('../features/money/HomePage')).HomePage }),
  payTo: async () => ({ Component: (await import('../features/money/PayToPage')).PayToPage }),
  scanQr: async () => ({ Component: (await import('../features/money/ScanQrPage')).ScanQrPage }),
  receive: async () => ({ Component: (await import('../features/money/ReceivePage')).ReceivePage }),
  shopMode: async () => ({ Component: (await import('../features/money/ShopModePage')).ShopModePage }),
  history: async () => ({ Component: (await import('../features/money/HistoryPage')).HistoryPage }),
  paymentDetail: async () => ({ Component: (await import('../features/money/PaymentDetailPage')).PaymentDetailPage }),
  splash: async () => ({ Component: (await import('../features/onboarding/SplashPage')).SplashPage }),
  welcome: async () => ({ Component: (await import('../features/onboarding/WelcomePage')).WelcomePage }),
  language: async () => ({ Component: (await import('../features/onboarding/LanguagePage')).LanguagePage }),
  login: async () => ({ Component: (await import('../features/onboarding/LoginPage')).LoginPage }),
  signup: async () => ({ Component: (await import('../features/onboarding/SignupPage')).SignupPage }),
  verify: async () => ({ Component: (await import('../features/onboarding/VerifyPage')).VerifyPage }),
  aboutYou: async () => ({ Component: (await import('../features/onboarding/AboutYouPage')).AboutYouPage }),
  linkBank: async () => ({ Component: (await import('../features/onboarding/LinkBankPage')).LinkBankPage }),
  setPin: async () => ({ Component: (await import('../features/onboarding/SetPinPage')).SetPinPage }),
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
      ...routesFor('standalone'),
      { Component: AppShell, children: routesFor('app') },
      { Component: OnboardingLayout, children: routesFor('onboarding') },
      { Component: FocusLayout, children: routesFor('focus') },
      { Component: ConsoleLayout, children: routesFor('console') },
      { path: '*', Component: NotFoundPage },
    ],
  },
]

export const router = createBrowserRouter(routes)
