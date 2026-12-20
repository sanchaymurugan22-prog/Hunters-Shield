import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** A row that opens another screen: icon, name, a short value, and an arrow. */
export function LinkRow({ to, icon: Icon, label, value, badge }: { to: string; icon: LucideIcon; label: string; value?: string; badge?: ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-3 py-3.5 text-ink no-underline hover:opacity-80">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
        <Icon size={19} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold">{label}</span>
        {value ? <span className="truncate text-[13px] text-ink-muted">{value}</span> : null}
      </span>
      {badge}
      <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-muted" />
    </Link>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="m-0 px-1 text-xs font-extrabold tracking-[0.6px] text-ink-muted">{children}</h2>
}
