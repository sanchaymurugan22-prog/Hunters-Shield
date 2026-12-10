import {
  ArrowDownToLine,
  ArrowRight,
  Flag,
  GraduationCap,
  History,
  House,
  MessageSquare,
  PieChart,
  ScanLine,
  Search,
  TriangleAlert,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  key: string
  to: string
  icon: LucideIcon
}

/** Laptop sidebar, in the two groups from the design. */
export const SIDEBAR: { section: 'money' | 'protection'; items: NavItem[] }[] = [
  {
    section: 'money',
    items: [
      { key: 'home', to: '/', icon: House },
      { key: 'pay', to: '/pay', icon: ArrowRight },
      { key: 'scan', to: '/scan', icon: ScanLine },
      { key: 'receive', to: '/receive', icon: ArrowDownToLine },
      { key: 'history', to: '/history', icon: History },
      { key: 'safetyReport', to: '/safety-report', icon: PieChart },
    ],
  },
  {
    section: 'protection',
    items: [
      { key: 'scamScanner', to: '/scanner', icon: Search },
      { key: 'askHunter', to: '/ask', icon: MessageSquare },
      { key: 'familyGuardian', to: '/family', icon: Users },
      { key: 'recovery', to: '/recovery', icon: TriangleAlert },
      { key: 'scamSchool', to: '/school', icon: GraduationCap },
      { key: 'reportScam', to: '/report-scam', icon: Flag },
    ],
  },
]

/** Phone bottom menu. The middle slot is the big Scan QR button. */
export const TABS: { left: NavItem[]; centre: NavItem; right: NavItem[] } = {
  left: [
    { key: 'home', to: '/', icon: House },
    { key: 'report', to: '/safety-report', icon: PieChart },
  ],
  centre: { key: 'scan', to: '/scan', icon: ScanLine },
  right: [
    { key: 'history', to: '/history', icon: History },
    { key: 'profile', to: '/profile', icon: User },
  ],
}
