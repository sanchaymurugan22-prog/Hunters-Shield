/**
 * Every screen in the "Hunter's Shield — App Designs" canvas, mapped to its route.
 * `phone` and `laptop` are the screen numbers on the canvas; `step` is the build step
 * (docs/build-plan.md) that turns the placeholder into the real screen.
 * Layouts: standalone = full screen, no frame (splash, welcome); onboarding = sign-up and setup;
 * app = sidebar or bottom menu; focus = payment flow; console = bank and demo consoles.
 */
export type ScreenLayout = 'standalone' | 'onboarding' | 'app' | 'focus' | 'console'

export interface Screen {
  id: string
  path: string
  title: string
  layout: ScreenLayout
  step: number
  phone?: number
  laptop?: number
}

export const SCREENS: readonly Screen[] = [
  // Getting started
  { id: 'splash', path: '/start', title: 'Splash', layout: 'standalone', step: 5, phone: 1 },
  { id: 'welcome', path: '/welcome', title: 'Welcome', layout: 'standalone', step: 5, phone: 3, laptop: 1 },
  { id: 'language', path: '/language', title: 'Choose language', layout: 'onboarding', step: 5, phone: 2, laptop: 2 },
  { id: 'login', path: '/login', title: 'Log in', layout: 'onboarding', step: 5, phone: 4, laptop: 3 },
  { id: 'signup', path: '/signup', title: 'Sign up', layout: 'onboarding', step: 5, phone: 5, laptop: 4 },
  { id: 'verify', path: '/verify', title: 'Verify code', layout: 'onboarding', step: 5, phone: 6, laptop: 5 },
  { id: 'aboutYou', path: '/setup/about-you', title: 'About your payments', layout: 'onboarding', step: 5, phone: 7, laptop: 6 },
  { id: 'linkBank', path: '/setup/link-bank', title: 'Link bank', layout: 'onboarding', step: 5, phone: 8, laptop: 7 },
  { id: 'setPin', path: '/setup/pin', title: 'Set app PIN', layout: 'onboarding', step: 5, phone: 9, laptop: 8 },
  { id: 'setUpiPin', path: '/setup/upi-pin', title: 'Set UPI PIN', layout: 'onboarding', step: 5 },
  { id: 'myAccounts', path: '/setup/accounts', title: 'Bank accounts', layout: 'onboarding', step: 5 },

  // Main app
  { id: 'home', path: '/', title: 'Home', layout: 'app', step: 6, phone: 10, laptop: 9 },
  { id: 'payTo', path: '/pay', title: 'Pay to', layout: 'app', step: 6, phone: 11, laptop: 10 },
  { id: 'scanQr', path: '/scan', title: 'Scan QR', layout: 'app', step: 6, phone: 12, laptop: 11 },
  { id: 'receive', path: '/receive', title: 'Receive money', layout: 'app', step: 6, phone: 34, laptop: 33 },
  { id: 'balance', path: '/balance', title: 'Check balance', layout: 'app', step: 6 },
  { id: 'connectedApps', path: '/settings/apps', title: 'Connected apps', layout: 'app', step: 10 },
  { id: 'history', path: '/history', title: 'History', layout: 'app', step: 6, phone: 21, laptop: 20 },
  { id: 'paymentDetail', path: '/history/:paymentId', title: 'Payment details', layout: 'app', step: 6, phone: 22, laptop: 21 },
  { id: 'safetyReport', path: '/safety-report', title: 'Safety Report', layout: 'app', step: 7, phone: 20, laptop: 19 },
  { id: 'scamScanner', path: '/scanner', title: 'Scam Scanner', layout: 'app', step: 8, phone: 23, laptop: 22 },
  { id: 'scanResult', path: '/scanner/result', title: 'Scan result', layout: 'app', step: 8, phone: 24, laptop: 23 },
  { id: 'askHunter', path: '/ask', title: 'Ask Hunter', layout: 'app', step: 8, phone: 25, laptop: 24 },
  { id: 'scamSchool', path: '/school', title: 'Scam School', layout: 'app', step: 8, phone: 26, laptop: 25 },
  { id: 'reportScam', path: '/report-scam', title: 'Report a scam', layout: 'app', step: 8, phone: 27, laptop: 26 },
  { id: 'familyGuardian', path: '/family', title: 'Family Guardian', layout: 'app', step: 9, phone: 28, laptop: 27 },
  { id: 'recovery', path: '/recovery', title: 'Recovery Helper', layout: 'app', step: 9, phone: 30, laptop: 29 },
  { id: 'complaint', path: '/recovery/complaint', title: 'Complaint draft', layout: 'app', step: 9, phone: 31, laptop: 30 },
  { id: 'evidence', path: '/evidence', title: 'Evidence Locker', layout: 'app', step: 9, phone: 32, laptop: 31 },
  { id: 'notifications', path: '/notifications', title: 'Notifications', layout: 'app', step: 9, phone: 33, laptop: 32 },
  { id: 'shopMode', path: '/shop', title: 'Shop mode', layout: 'app', step: 6, phone: 35, laptop: 34 },
  { id: 'profile', path: '/profile', title: 'Profile', layout: 'app', step: 10, phone: 36, laptop: 35 },
  { id: 'settings', path: '/settings', title: 'Settings', layout: 'app', step: 10, phone: 37, laptop: 36 },
  { id: 'smartLimits', path: '/settings/limits', title: 'Smart Limits', layout: 'app', step: 10, phone: 38, laptop: 37 },
  { id: 'privacy', path: '/settings/privacy', title: 'Privacy and permissions', layout: 'app', step: 10, phone: 39, laptop: 38 },
  { id: 'systemCheck', path: '/system', title: 'System check', layout: 'app', step: 2 },

  // Payment flow: full attention, no menus
  { id: 'qrCheck', path: '/pay/qr-check', title: 'QR Check warning', layout: 'app', step: 7, phone: 13, laptop: 12 },
  { id: 'amount', path: '/pay/amount', title: 'Enter amount', layout: 'app', step: 7, phone: 14, laptop: 13 },
  { id: 'pinGreen', path: '/pay/pin', title: 'Green: enter PIN', layout: 'app', step: 7, phone: 15, laptop: 14 },
  { id: 'amberWarning', path: '/pay/warning', title: 'Amber warning', layout: 'app', step: 7, phone: 16, laptop: 15 },
  { id: 'guardian', path: '/pay/guardian', title: 'Red: Hunter Guardian', layout: 'focus', step: 7, phone: 17, laptop: 16 },
  { id: 'scamStopped', path: '/pay/stopped', title: 'Scam stopped', layout: 'app', step: 7, phone: 18, laptop: 17 },
  { id: 'paySuccess', path: '/pay/done', title: 'Payment done', layout: 'app', step: 7, phone: 19, laptop: 18 },
  { id: 'handOff', path: '/pay/open-app', title: 'Open your payment app', layout: 'app', step: 7 },
  { id: 'joinFamily', path: '/join/:code', title: 'Join a family', layout: 'standalone', step: 19 },
  { id: 'verify-seal', path: '/verify-seal', title: 'Check a sealed file', layout: 'standalone', step: 20 },
  { id: 'familyAlert', path: '/family/alert', title: 'Alert on family phone', layout: 'focus', step: 9, phone: 29, laptop: 28 },

  // Bank and demo consoles (laptop only)
  { id: 'bankControl', path: '/bank', title: 'Bank Control Room', layout: 'console', step: 11, laptop: 40 },
  { id: 'demoPanel', path: '/demo', title: 'Demo Control Panel', layout: 'console', step: 11, laptop: 39 },
]

export const screenById = (id: string) => SCREENS.find((s) => s.id === id)
