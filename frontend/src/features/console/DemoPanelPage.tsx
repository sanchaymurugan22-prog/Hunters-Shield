import { MessageSquareWarning, MonitorUp, Phone, Play, QrCode, RotateCcw, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Badge, Button, Card } from '../../components/ui'
import { cn } from '../../lib/cn'
import { rupees } from '../../lib/format'
import { CASE } from '../family/data'
import { savePayment } from '../pay/draft'
import { scorePayment } from '../pay/score'
import { analyze } from '../protect/analyze'
import { saveScan, SAMPLE_MESSAGE } from '../protect/scanStore'
import { resetSettings } from '../settings/settings'

type Scene = 'arrest' | 'kyc' | 'screen' | 'sim' | 'qr'
const SCENES: { id: Scene; icon: typeof Phone }[] = [
  { id: 'arrest', icon: Phone },
  { id: 'kyc', icon: MessageSquareWarning },
  { id: 'screen', icon: MonitorUp },
  { id: 'sim', icon: Smartphone },
  { id: 'qr', icon: QrCode },
]
const PEOPLE = ['meena', 'ravi', 'divya', 'aakash'] as const
const SCAM_UPI = 'rbi.safe.acc@ybl'
const LOG_KEY = 'hs.demoLog'

interface LogLine {
  at: string
  text: string
  level?: 'red' | 'amber' | 'green'
}

/** Acts out scams with fake data so judges can watch Hunter respond. Nothing real is touched. */
export function DemoPanelPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [person, setPerson] = useState<(typeof PEOPLE)[number]>('meena')
  const [amount, setAmount] = useState(48000)
  const [time, setTime] = useState('11:40')
  const [hardness, setHardness] = useState(3)
  const [onCall, setOnCall] = useState(true)
  const [newReceiver, setNewReceiver] = useState(true)
  const [familyOnline, setFamilyOnline] = useState(false)
  const [log, setLogState] = useState<LogLine[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(LOG_KEY) ?? '[]') as LogLine[]
    } catch {
      return []
    }
  })
  // Kept for this tab, so the log is still there after the scene opens and you come back.
  const setLog = (lines: LogLine[]) => {
    setLogState(lines)
    try {
      sessionStorage.setItem(LOG_KEY, JSON.stringify(lines))
    } catch {
      /* ignore */
    }
  }

  const play = (scene: Scene) => {
    const stamp = (s: number) => {
      const [h, m] = time.split(':').map(Number)
      const d = new Date(2026, 11, 10, h, m, s)
      return d.toTimeString().slice(0, 8)
    }
    const at = new Date(`2026-12-10T${time}:00+05:30`)
    if (scene === 'kyc') {
      saveScan(analyze('message', SAMPLE_MESSAGE))
      setLog([
        { at: stamp(2), text: 'sms.received sender=VM-SBIKYC' },
        { at: stamp(3), text: 'scanner.check pattern=kyc verdict=scam', level: 'red' },
      ])
      void navigate('/scanner/result')
      return
    }
    if (scene === 'qr') {
      setLog([
        { at: stamp(2), text: 'qr.scan pa=rahul.traders@okaxis pn="Anna Stores"' },
        { at: stamp(3), text: 'qr.name_mismatch registry="Rahul Traders"', level: 'amber' },
      ])
      void navigate('/pay/qr-check?pa=rahul.traders@okaxis&pn=Anna%20Stores')
      return
    }
    const upi = newReceiver ? SCAM_UPI : 'ravi.kumar@okhdfc'
    const result = scorePayment({
      upi,
      amount,
      at,
      onUnknownCall: onCall || scene === 'arrest',
      screenSharing: scene === 'screen',
    })
    // Harder scenes hide more signs; SIM swap adds its own.
    const score = Math.min(99, Math.max(1, result.score + (scene === 'sim' ? 22 : 0) - (hardness - 3) * 4))
    const level = score >= 70 ? 'red' : score >= 40 ? 'amber' : 'green'
    const final = { ...result, score, level } as const
    savePayment({ upi, name: newReceiver ? 'RBI Safe Account' : 'Ravi Kumar', amount, result: final, onCall: onCall || scene === 'arrest', caller: CASE.caller, at: at.toISOString(), cleared: level === 'green' })
    setLog([
      ...(onCall || scene === 'arrest' ? [{ at: stamp(2), text: 'call.start caller=+91 7XXXX unknown' }] : []),
      ...(scene === 'screen' ? [{ at: stamp(10), text: 'device.screen_share app=QuickSupport' }] : []),
      ...(scene === 'sim' ? [{ at: stamp(10), text: 'device.sim_changed 2h ago' }] : []),
      { at: stamp(31), text: `pay.intent ${rupees(amount)} → ${newReceiver ? 'new receiver' : 'known contact'}` },
      { at: stamp(31), text: `shield.score = ${score} ${level.toUpperCase()}`, level },
      ...(level === 'red' ? [{ at: stamp(32), text: 'guardian.cut_call ✓' }] : []),
      ...(familyOnline && level !== 'green' ? [{ at: stamp(33), text: 'family.alert ✓' }] : []),
    ])
    void navigate(level === 'red' ? '/pay/guardian' : level === 'amber' ? '/pay/warning' : '/pay/pin')
  }

  const reset = () => {
    sessionStorage.clear()
    resetSettings()
    setLog([])
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <Badge tone="caution" className="self-start">
            {t('demo.badge')}
          </Badge>
          <h1 className="m-0 text-[28px] font-extrabold">{t('demo.title')}</h1>
          <p className="m-0 max-w-2xl text-ink-muted">{t('demo.subtitle')}</p>
        </div>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('demo.step1')}</h2>
            {SCENES.map(({ id, icon: Icon }) => (
              <div key={id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-danger-100 text-danger-600">
                  <Icon size={20} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">{t(`demo.scene.${id}.title`)}</span>
                  <span className="text-[13px] text-ink-muted">{t(`demo.scene.${id}.sub`, { amount: rupees(amount) })}</span>
                </span>
                <Button
                  aria-label={t('demo.play', { name: t(`demo.scene.${id}.title`) })}
                  onClick={() => play(id)}
                  icon={<Play size={18} aria-hidden className="shrink-0 fill-current" />}
                  className="size-11 shrink-0 px-0!"
                />
              </div>
            ))}
          </Card>
          <Card padding="lg" className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('demo.step2')}</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="radiogroup" aria-label={t('demo.step2')}>
              {PEOPLE.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={person === p}
                  onClick={() => setPerson(p)}
                  className={cn(
                    'flex cursor-pointer flex-col items-start gap-0.5 rounded-2xl border p-3.5 text-left',
                    person === p ? 'border-blue-500 bg-blue-100/60' : 'border-line bg-white',
                  )}
                >
                  <span className="font-bold text-ink">{t(`demo.person.${p}.name`)}</span>
                  <span className="text-[13px] text-ink-muted">{t(`demo.person.${p}.sub`)}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-4">
            <h2 className="m-0 text-base font-extrabold">{t('demo.step3')}</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm font-bold">
                {t('demo.amount')}
                <input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
                  className="h-11 rounded-2xl border border-line bg-white px-3 font-normal outline-none focus:border-blue-500"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-bold">
                {t('demo.time')}
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value || '11:40')}
                  className="h-11 rounded-2xl border border-line bg-white px-3 font-normal outline-none focus:border-blue-500"
                />
              </label>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-bold">{t('demo.hardness')}</span>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={hardness === n}
                    onClick={() => setHardness(n)}
                    className={cn(
                      'h-10 cursor-pointer rounded-xl border text-sm font-bold',
                      hardness === n ? 'bg-brand border-0 text-white' : 'border-line bg-white text-ink',
                    )}
                  >
                    L{n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                ['onCall', onCall, setOnCall],
                ['newReceiver', newReceiver, setNewReceiver],
                ['familyOnline', familyOnline, setFamilyOnline],
              ].map(([k, v, set]) => (
                <button
                  key={k as string}
                  type="button"
                  aria-pressed={v as boolean}
                  onClick={() => (set as (b: boolean) => void)(!(v as boolean))}
                  className={cn(
                    'cursor-pointer rounded-full border px-3.5 py-2 text-sm font-bold',
                    v ? 'border-safe-600 bg-safe-100 text-safe-700' : 'border-line bg-white text-ink-muted',
                  )}
                >
                  {v ? '✓ ' : ''}
                  {t(`demo.flag.${k as string}`)}
                </button>
              ))}
            </div>
          </Card>
          <section className="bg-hero relative overflow-hidden rounded-[var(--radius-card,24px)] text-white shadow-[var(--shadow-hero)]">
            <div className="flex items-center justify-between px-5 pt-4">
              <h2 className="m-0 text-base font-extrabold">{t('demo.log')}</h2>
              <Button variant="secondary" icon={<RotateCcw size={16} aria-hidden />} onClick={reset}>
                {t('demo.reset')}
              </Button>
            </div>
            <ol aria-live="polite" className="m-0 flex min-h-40 list-none flex-col gap-1.5 p-5 font-mono text-[13px]">
              {log.length ? (
                log.map((l, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-[#8b95c9]">{l.at}</span>
                    <span className={cn(l.level === 'red' && 'text-[#ff8a85]', l.level === 'amber' && 'text-[#ffc27a]', l.level === 'green' && 'text-[#6ee7a8]')}>{l.text}</span>
                  </li>
                ))
              ) : (
                <li className="text-[#8b95c9]">{t('demo.empty')}</li>
              )}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}
