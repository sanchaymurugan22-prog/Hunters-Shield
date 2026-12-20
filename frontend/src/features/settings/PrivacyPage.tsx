import { Bell, Camera, Check, Download, MapPin, Mic, PhoneCall, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Badge, Button, Card, PageHeader, Toggle, type BadgeTone } from '../../components/ui'
import { getSession, resetSession } from '../session/session'
import { getSettings, resetSettings, updateSettings, useSettings } from './settings'

type State = 'granted' | 'denied' | 'prompt' | 'unsupported'
type Perm = 'microphone' | 'camera' | 'notifications' | 'geolocation'

const PERMS: { key: Perm; icon: typeof Mic }[] = [
  { key: 'microphone', icon: Mic },
  { key: 'camera', icon: Camera },
  { key: 'notifications', icon: Bell },
  { key: 'geolocation', icon: MapPin },
]

const TONE: Record<State, BadgeTone> = { granted: 'safe', denied: 'danger', prompt: 'neutral', unsupported: 'neutral' }

/** Ask the browser what this site may use right now. */
async function readState(key: Perm): Promise<State> {
  if (key === 'notifications' && 'Notification' in window) {
    return Notification.permission === 'default' ? 'prompt' : (Notification.permission as State)
  }
  try {
    const result = await navigator.permissions.query({ name: key as PermissionName })
    return result.state as State
  } catch {
    return 'unsupported'
  }
}

async function ask(key: Perm) {
  try {
    if (key === 'notifications') await Notification.requestPermission()
    else if (key === 'geolocation') await new Promise((ok) => navigator.geolocation.getCurrentPosition(ok, ok, { maximumAge: 600_000 }))
    else {
      const stream = await navigator.mediaDevices.getUserMedia(key === 'camera' ? { video: true } : { audio: true })
      stream.getTracks().forEach((track) => track.stop())
    }
  } catch {
    /* the person said no, or the device has none */
  }
}

export function PrivacyPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const settings = useSettings()
  const [states, setStates] = useState<Partial<Record<Perm, State>>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)

  const refresh = () => void Promise.all(PERMS.map(async (p) => [p.key, await readState(p.key)] as const)).then((list) => setStates(Object.fromEntries(list)))
  useEffect(refresh, [])

  const download = () => {
    const data = { exportedAt: new Date().toISOString(), profile: getSession(), settings: getSettings() }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'hunters-shield-my-data.json' })
    a.click()
    URL.revokeObjectURL(url)
  }

  const deleteAll = () => {
    resetSettings()
    resetSession()
    try {
      sessionStorage.clear()
    } catch {
      /* ignore */
    }
    void navigate('/start', { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('privacy.title')} subtitle={t('privacy.subtitle')} backTo="/settings" crumbs={[{ label: t('settings.title'), to: '/settings' }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-1">
          <h2 className="m-0 mb-1 text-base font-extrabold">{t('privacy.permissions')}</h2>
          {PERMS.map(({ key, icon: Icon }) => {
            const state = states[key] ?? 'prompt'
            return (
              <div key={key} className="flex items-center gap-3 border-b border-line py-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                  <Icon size={19} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">{t(`privacy.perm.${key}`)}</span>
                  <span className="text-[13px] text-ink-muted">{t(`privacy.why.${key}`)}</span>
                </span>
                {state === 'prompt' ? (
                  <Button variant="secondary" onClick={() => void ask(key).then(refresh)}>
                    {t('privacy.allow')}
                  </Button>
                ) : (
                  <Badge tone={TONE[state]}>{t(`privacy.state.${state}`)}</Badge>
                )}
              </div>
            )
          })}
          <div className="flex items-center gap-3 py-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-soft text-ink-muted">
              <PhoneCall size={19} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-bold">{t('privacy.perm.calls')}</span>
              <span className="text-[13px] text-ink-muted">{t('privacy.why.calls')}</span>
            </span>
            <Badge tone="info">{t('privacy.androidApp')}</Badge>
          </div>
          {Object.values(states).includes('denied') ? <p className="m-0 text-[13px] text-ink-muted">{t('privacy.deniedHelp')}</p> : null}
        </Card>
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('privacy.promises')}</h2>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {(['pin', 'sell', 'chain', 'calls'] as const).map((k) => (
                <li key={k} className="flex items-start gap-2.5 text-[15px]">
                  <Check size={18} aria-hidden className="mt-0.5 shrink-0 text-safe-600" />
                  {t(`privacy.promise.${k}`)}
                </li>
              ))}
            </ul>
            <p className="m-0 text-[13px] text-ink-muted">{t('privacy.dpdp')}</p>
          </Card>
          <Card className="flex flex-col gap-1">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('privacy.yourData')}</h2>
            <Toggle label={t('privacy.share')} description={t('privacy.shareSub')} checked={settings.shareSignals} onChange={(v) => updateSettings({ shareSignals: v })} />
            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              <Button variant="secondary" icon={<Download size={18} aria-hidden />} onClick={download}>
                {t('privacy.download')}
              </Button>
              <Button variant="secondary" icon={<Trash2 size={18} aria-hidden />} className="text-danger-600" onClick={() => setConfirmDelete(true)}>
                {t('privacy.delete')}
              </Button>
            </div>
            {confirmDelete ? (
              <div role="alertdialog" aria-labelledby="delete-title" className="mt-3 flex flex-col gap-3 rounded-2xl border border-danger-100 bg-danger-100/50 p-4">
                <strong id="delete-title">{t('privacy.deleteTitle')}</strong>
                <span className="text-sm text-ink-muted">{t('privacy.deleteBody')}</span>
                <div className="flex flex-wrap gap-3">
                  <Button variant="danger" onClick={deleteAll}>
                    {t('privacy.deleteYes')}
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                    {t('privacy.keep')}
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  )
}
