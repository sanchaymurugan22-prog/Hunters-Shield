import { Info } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, PageHeader, TextField } from '../../components/ui'
import { cn } from '../../lib/cn'
import { connectApp, PAY_APPS, useApps, type PayAppId } from '../account/apps'
import { useAccount } from '../account/useAccount'
import { isUpiId } from '../money/upi'

/** Profile → My account → Connected apps. */
export function ConnectedAppsPage() {
  const { t } = useTranslation()
  const { uid } = useAccount()
  const { upi } = useApps(uid)
  const [editing, setEditing] = useState<PayAppId | null>(null)
  const [value, setValue] = useState('')
  const [bad, setBad] = useState(false)

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!uid || !editing) return
    if (!isUpiId(value)) return setBad(true)
    connectApp(uid, editing, value)
    setEditing(null)
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title={t('apps.title')} subtitle={t('apps.body')} backTo="/profile" crumbs={[{ label: t('nav.profile'), to: '/profile' }]} />
      <Card className="flex flex-col divide-y divide-line py-1">
        {PAY_APPS.map((app) => {
          const name = app.name || t('apps.other')
          const mine = upi[app.id]
          return (
            <div key={app.id} className="flex flex-col gap-3 py-3.5">
              <div className="flex items-center gap-3">
                <span aria-hidden className={cn('flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br text-sm font-extrabold text-white', app.tone)}>
                  {app.short}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">{name}</span>
                  <span className={cn('truncate text-[13px]', mine ? 'text-safe-700' : 'text-ink-muted')}>{mine ?? t('apps.notConnected')}</span>
                </span>
                {mine ? (
                  <Button variant="ghost" onClick={() => uid && connectApp(uid, app.id, null)} aria-label={t('apps.removeName', { name })}>
                    {t('apps.remove')}
                  </Button>
                ) : editing === app.id ? null : (
                  <Button
                    variant="secondary"
                    aria-label={t('apps.connectName', { name })}
                    onClick={() => {
                      setEditing(app.id)
                      setValue('')
                      setBad(false)
                    }}
                  >
                    {t('apps.connect')}
                  </Button>
                )}
              </div>
              {editing === app.id ? (
                <form onSubmit={save} className="flex flex-col gap-3">
                  <TextField
                    label={t('apps.upiLabel', { name })}
                    placeholder={app.example}
                    value={value}
                    autoCapitalize="none"
                    autoFocus
                    onChange={(e) => {
                      setValue(e.target.value)
                      setBad(false)
                    }}
                    error={bad ? t('pay.upiHint') : undefined}
                  />
                  <div className="flex gap-2">
                    <Button type="submit">{t('apps.save')}</Button>
                    <Button variant="ghost" onClick={() => setEditing(null)}>
                      {t('apps.cancel')}
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>
          )
        })}
      </Card>
      <div className="flex gap-3 rounded-2xl bg-surface-soft p-4 text-sm leading-[21px]">
        <Info size={18} aria-hidden className="mt-0.5 shrink-0 text-blue-600" />
        <p className="m-0">{t('apps.honest')}</p>
      </div>
    </div>
  )
}
