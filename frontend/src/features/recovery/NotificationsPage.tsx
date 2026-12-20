import { BellRing, CircleCheck, Megaphone, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button, Card, PageHeader, Segmented, Toggle } from '../../components/ui'
import { cn } from '../../lib/cn'
import { dayLabel, timeOf } from '../../lib/format'
import { NOTIFICATIONS, type NotificationType } from '../family/data'

const ICON = {
  scamStopped: { icon: ShieldAlert, tone: 'bg-danger-100 text-danger-600' },
  complaintReady: { icon: CircleCheck, tone: 'bg-blue-100 text-blue-600' },
  sentRavi: { icon: ShieldCheck, tone: 'bg-safe-100 text-safe-600' },
  ammaHold: { icon: Users, tone: 'bg-caution-100 text-caution-600' },
  nearYou: { icon: Megaphone, tone: 'bg-danger-100 text-danger-600' },
  report: { icon: BellRing, tone: 'bg-[#f1eafd] text-purple-600' },
} as const

type Filter = 'all' | NotificationType

export function NotificationsPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? 'en'
  const [filter, setFilter] = useState<Filter>('all')
  const [read, setRead] = useState<Set<string>>(() => new Set(['n5', 'n6']))
  const [prefs, setPrefs] = useState({ stopped: true, every: false, near: true, monthly: true })
  const [items] = useState(() => {
    const now = Date.now()
    const today = dayLabel(new Date(now).toISOString(), lang)
    return NOTIFICATIONS.map((n) => {
      const at = new Date(now - n.minutesAgo * 60_000).toISOString()
      return { ...n, at, today: dayLabel(at, lang) === today }
    })
  })
  const shown = items.filter((n) => filter === 'all' || n.type === filter)
  const groups = [
    { key: 'today', items: shown.filter((n) => n.today) },
    { key: 'earlier', items: shown.filter((n) => !n.today) },
  ].filter((g) => g.items.length)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('nav.notifications')}
        backTo="/"
        actions={
          <Button variant="ghost" onClick={() => setRead(new Set(NOTIFICATIONS.map((n) => n.id)))}>
            {t('notes.readAll')}
          </Button>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
        <div className="flex flex-col gap-4">
          <Segmented
            label={t('notes.filter')}
            value={filter}
            onChange={setFilter}
            options={(['all', 'safety', 'payments', 'family'] as const).map((v) => ({ value: v, label: t(`notes.type.${v}`) }))}
          />
          {groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-2">
              <h2 className="m-0 px-1 text-xs font-extrabold tracking-[0.6px] text-ink-muted">{t(`notes.${g.key}`)}</h2>
              <Card padding="none" className="overflow-hidden">
                <ul className="m-0 list-none p-0">
                  {g.items.map((n) => {
                    const { icon: Icon, tone } = ICON[n.key]
                    const unread = !read.has(n.id)
                    return (
                      <li key={n.id} className="border-b border-line last:border-0">
                        <Link
                          to={n.to}
                          onClick={() => setRead((r) => new Set(r).add(n.id))}
                          className={cn('flex items-start gap-3 px-4 py-4 text-ink no-underline hover:bg-surface-soft', unread && 'bg-blue-100/40')}
                        >
                          <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tone)}>
                            <Icon size={20} aria-hidden />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="font-bold">{t(`notes.item.${n.key}.title`)}</span>
                            <span className="text-sm text-ink-muted">{t(`notes.item.${n.key}.body`)}</span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1.5 text-xs text-ink-muted">
                            {n.today ? timeOf(n.at, lang) : dayLabel(n.at, lang)}
                            {unread ? <span className="size-2.5 rounded-full bg-blue-600" aria-label={t('notes.unread')} /> : null}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            </section>
          ))}
        </div>
        <Card className="flex flex-col gap-1 self-start">
          <h2 className="m-0 mb-1 text-base font-extrabold">{t('notes.alertMe')}</h2>
          <div className="flex flex-col divide-y divide-line">
            {(['stopped', 'every', 'near', 'monthly'] as const).map((k) => (
              <Toggle key={k} label={t(`notes.pref.${k}`)} checked={prefs[k]} onChange={(v) => setPrefs((p) => ({ ...p, [k]: v }))} />
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
