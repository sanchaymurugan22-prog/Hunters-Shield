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
  'verify-seal': async () => ({ Component: (await import('../features/verify/VerifyPage')).VerifyPage }),
  joinFamily: async () => ({ Component: (await import('../features/family/JoinFamilyPage')).JoinFamilyPage }),
  profile: async () => ({ Component: (await import('../features/settings/ProfilePage')).ProfilePage }),
  settings: async () => ({ Component: (await import('../features/settings/SettingsPage')).SettingsPage }),
  smartLimits: async () => ({ Component: (await import('../features/settings/SmartLimitsPage')).SmartLimitsPage }),
  privacy: async () => ({ Component: (await import('../features/settings/PrivacyPage')).PrivacyPage }),
  bankControl: async () => ({ Component: (await import('../features/console/BankControlPage')).BankControlPage }),
  demoPanel: async () => ({ Component: (await import('../features/console/DemoPanelPage')).DemoPanelPage }),
  familyGuardian: async () => ({ Component: (await import('../features/family/FamilyGuardianPage')).FamilyGuardianPage }),
  familyAlert: async () => ({ Component: (await import('../features/family/FamilyAlertPage')).FamilyAlertPage }),
  recovery: async () => ({ Component: (await import('../features/recovery/RecoveryPage')).RecoveryPage }),
  complaint: async () => ({ Component: (await import('../features/recovery/ComplaintPage')).ComplaintPage }),
  evidence: async () => ({ Component: (await import('../features/recovery/EvidencePage')).EvidencePage }),
  notifications: async () => ({ Component: (await import('../features/recovery/NotificationsPage')).NotificationsPage }),
  scamScanner: async () => ({ Component: (await import('../features/protect/ScamScannerPage')).ScamScannerPage }),
  scanResult: async () => ({ Component: (await import('../features/protect/ScanResultPage')).ScanResultPage }),
  askHunter: async () => ({ Component: (await import('../features/protect/AskHunterPage')).AskHunterPage }),
  scamSchool: async () => ({ Component: (await import('../features/protect/ScamSchoolPage')).ScamSchoolPage }),
  reportScam: async () => ({ Component: (await import('../features/protect/ReportScamPage')).ReportScamPage }),
  qrCheck: async () => ({ Component: (await import('../features/pay/QrCheckPage')).QrCheckPage }),
  amount: async () => ({ Component: (await import('../features/pay/AmountPage')).AmountPage }),
  pinGreen: async () => ({ Component: (await import('../features/pay/UpiPinPage')).UpiPinPage }),
  amberWarning: async () => ({ Component: (await import('../features/pay/AmberWarningPage')).AmberWarningPage }),
  guardian: async () => ({ Component: (await import('../features/pay/GuardianPage')).GuardianPage }),
  scamStopped: async () => ({ Component: (await import('../features/pay/ScamStoppedPage')).ScamStoppedPage }),
  paySuccess: async () => ({ Component: (await import('../features/pay/PaySuccessPage')).PaySuccessPage }),
  safetyReport: async () => ({ Component: (await import('../features/pay/SafetyReportPage')).SafetyReportPage }),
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
  setUpiPin: async () => ({ Component: (await import('../features/onboarding/SetUpiPinPage')).SetUpiPinPage }),
  myAccounts: async () => ({ Component: (await import('../features/onboarding/AccountsPage')).AccountsPage }),
  balance: async () => ({ Component: (await import('../features/money/BalancePage')).BalancePage }),
  connectedApps: async () => ({ Component: (await import('../features/settings/ConnectedAppsPage')).ConnectedAppsPage }),
  handOff: async () => ({ Component: (await import('../features/pay/HandOffPage')).HandOffPage }),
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
