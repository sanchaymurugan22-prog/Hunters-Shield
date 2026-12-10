import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { getHealth } from '../../lib/api'
import { config } from '../../lib/config'
import { ShieldLogo } from '../../components/ShieldLogo'

type Status = 'checking' | 'ok' | 'notConfigured' | 'offline'

const tone: Record<Status, string> = {
  checking: 'bg-surface-soft text-ink-muted',
  ok: 'bg-safe-100 text-safe-600',
  notConfigured: 'bg-caution-100 text-caution-600',
  offline: 'bg-danger-100 text-danger-600',
}

function StatusRow({ label, status, detail }: { label: string; status: Status; detail?: string }) {
  const { t } = useTranslation()
  return (
    <li className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
      <span className="flex flex-1 flex-col">
        <span className="font-bold">{label}</span>
        {detail ? <span className="text-sm text-ink-muted">{detail}</span> : null}
      </span>
      <span className={`rounded-full px-3 py-1 text-sm font-bold ${tone[status]}`}>{t(`system.${status}`)}</span>
    </li>
  )
}

/**
 * Temporary start page for the project skeleton: confirms the laptop setup
 * (backend running, Firebase configured). Replaced by the real Splash screen in step 6.
 */
export function SystemCheckPage() {
  const { t } = useTranslation()
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth, retry: false })

  const apiStatus: Status = health.isPending ? 'checking' : health.isSuccess ? 'ok' : 'offline'
  const firebaseStatus: Status = config.firebase ? 'ok' : 'notConfigured'

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 px-5 py-12">
      <section className="bg-hero relative overflow-hidden rounded-[28px] p-7 text-white shadow-[var(--shadow-hero)]">
        <span aria-hidden className="bg-tricolour absolute inset-x-0 top-0 h-1" />
        <div className="flex items-center gap-4">
          <ShieldLogo size={56} />
          <div>
            <h1 className="m-0 text-3xl font-extrabold">{t('app.name')}</h1>
            <p className="m-0 mt-1 text-indigo-200">{t('app.tagline')}</p>
          </div>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="m-0 text-xl font-bold">{t('system.title')}</h2>
        <p className="mt-1 text-ink-muted">{t('system.subtitle')}</p>
        <ul className="m-0 mt-2 list-none p-0">
          <StatusRow
            label={t('system.api')}
            status={apiStatus}
            detail={health.data ? `${health.data.service} ${health.data.version}` : config.apiBaseUrl}
          />
          <StatusRow
            label={t('system.firebase')}
            status={firebaseStatus}
            detail={config.firebase?.projectId}
          />
        </ul>
        {health.data ? (
          <div className="mt-4">
            <h3 className="m-0 text-base font-bold">{t('system.providers')}</h3>
            <ul className="m-0 mt-2 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
              {Object.entries(health.data.providers).map(([name, mode]) => (
                <li key={name} className="flex justify-between rounded-xl bg-surface-soft px-3 py-2 text-sm">
                  <span className="font-semibold">{name}</span>
                  <span className="text-ink-muted">{mode}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="mb-0 mt-5 text-sm text-ink-muted">
          {t('system.environment')}: <strong>{config.appEnv}</strong>. {t('system.nextStep')}
        </p>
      </section>
    </main>
  )
}
