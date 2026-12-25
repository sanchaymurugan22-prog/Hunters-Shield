import { CircleCheck, FileText, ImagePlus, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { Button, ButtonLink, Card, ChipGroup, PageHeader, Segmented, TextField } from '../../components/ui'
import { anchorEvidence } from '../../lib/agents'
import { AlreadyReported, linkScammers, SCAM_FROM, reportScam, saveEvidence, useScamList } from '../account/community'
import { saveReportCase } from '../recovery/myCase'
import { fingerprint } from '../recovery/seal'
import { useSettings } from '../settings/settings'

/** Time to read the thank-you before the written complaint opens. */
const COMPLAINT_AFTER = 6_000

type Target = 'phone' | 'upi' | 'link' | 'qr' | 'app'
const KINDS = ['police', 'bank', 'care', 'job', 'other'] as const
type Kind = (typeof KINDS)[number]

/** Shown until the live Shared Scam List has reports. */
const MOST_REPORTED: { count: number; what: string; target: Target; kind: Kind }[] = [
  { count: 142, what: 'rbi.safe.acc@ybl', target: 'upi', kind: 'police' },
  { count: 98, what: 'sbi-kyc-verify.in', target: 'link', kind: 'bank' },
  { count: 76, what: '+91 70xxx x1180', target: 'phone', kind: 'care' },
  { count: 41, what: '"Earn ₹5,000 daily" Telegram group', target: 'app', kind: 'job' },
]

/** Report a scammer so everyone else gets warned. The person's name is never shown. */
export function ReportScamPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const initial: Target = params.get('upi') ? 'upi' : params.get('link') ? 'link' : 'phone'
  const [target, setTarget] = useState<Target>(initial)
  const [value, setValue] = useState(params.get('upi') ?? params.get('link') ?? params.get('phone') ?? '')
  const [kind, setKind] = useState<Kind | null>(null)
  /** Another number, UPI ID or link the same scammer used: this is what builds the scam network map. */
  const [also, setAlso] = useState('')
  const [receipt, setReceipt] = useState<{ url: string; name: string; sealed: boolean } | null>(null)
  const [story, setStory] = useState('')
  const [file, setFile] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const live = useScamList(6)
  const shownList = live?.length ? live.map((r) => ({ count: r.count, what: r.shown, target: r.type, kind: r.kind })) : MOST_REPORTED
  const fileRef = useRef<HTMLInputElement>(null)

  // The complaint for this report opens by itself, already written. The person reads it and sends it.
  const navigate = useNavigate()
  const { openComplaint } = useSettings()
  useEffect(() => {
    if (!sent || !openComplaint) return
    const timer = setTimeout(() => void navigate('/recovery/complaint?report=1'), COMPLAINT_AFTER)
    return () => clearTimeout(timer)
  }, [sent, openComplaint, navigate])

  /** Turns the report into a small file and seals its fingerprint, so it can be proved later when it was made. */
  const sealReport = async (reference: string) => {
    const at = new Date().toISOString()
    const text = JSON.stringify({ reference, at, type: target, reported: value.trim(), also: also.trim() || undefined, kind }, null, 2)
    const bytes = new TextEncoder().encode(text)
    const hash = await fingerprint(bytes.buffer)
    const name = `report-${reference}.json`
    const seal = await anchorEvidence([hash])
    await saveEvidence([
      {
        name,
        hash,
        caseId: 'mine',
        at,
        ...(seal ? { anchor: { tx: seal.transaction_hash, network: seal.network, root: seal.merkle_root, url: seal.explorer_url, leaves: [hash] } } : {}),
      },
    ]).catch(() => {})
    setReceipt({ url: URL.createObjectURL(new Blob([bytes], { type: 'application/json' })), name, sealed: !!seal })
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setFailure(null)
    if (!value.trim() || !kind) return
    setBusy(true)
    try {
      await reportScam(target, value, kind)
      const reference = `HS-${Date.now().toString(36).toUpperCase().slice(-6)}`
      saveReportCase(value, story)
      setSent(reference)
      if (also.trim()) void linkScammers(value, also).catch(() => {})
      void sealReport(reference)
    } catch (error) {
      setFailure(error instanceof AlreadyReported ? 'report2.already' : 'report2.failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('nav.reportScam')} subtitle={t('report2.subtitle', { count: 12480, formatted: (12480).toLocaleString('en-IN') })} backTo="/" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        {sent ? (
          <Card padding="lg" className="flex flex-col items-center gap-3 text-center" role="status">
            <CircleCheck size={48} aria-hidden className="text-safe-600" />
            <h2 className="m-0 text-2xl font-extrabold">{t('report2.sentTitle')}</h2>
            <p className="m-0 max-w-sm text-ink-muted">{t('report2.sentBody')}</p>
            <span className="rounded-full bg-surface-soft px-3 py-1 text-sm font-bold">{t('report2.reference', { ref: sent })}</span>
            {receipt ? (
              <p className="m-0 max-w-sm text-sm leading-[21px]">
                {t(receipt.sealed ? 'report2.sealed' : 'report2.notSealed')}{' '}
                <a href={receipt.url} download={receipt.name} className="font-bold text-blue-600">
                  {t('report2.receipt')}
                </a>
              </p>
            ) : null}
            {openComplaint ? <p className="m-0 text-sm font-semibold">{t('report2.opening')}</p> : null}
            <ButtonLink to="/recovery/complaint?report=1" icon={<FileText size={18} aria-hidden />}>
              {t('guardian.seeComplaint')}
            </ButtonLink>
            <ButtonLink to="/" variant="secondary">
              {t('stopped.home')}
            </ButtonLink>
          </Card>
        ) : (
          <Card padding="lg">
            <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold">{t('report2.what')}</span>
                <Segmented
                  label={t('report2.what')}
                  value={target}
                  onChange={(v) => {
                    setTarget(v)
                    setValue('')
                  }}
                  options={(['phone', 'upi', 'link', 'qr', 'app'] as const).map((v) => ({ value: v, label: t(`report2.target.${v}`) }))}
                />
              </div>
              <TextField
                label={t(`report2.label.${target}`)}
                placeholder={t(`report2.placeholder.${target}`)}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                error={touched && !value.trim() ? t('report2.needValue') : undefined}
              />
              <TextField label={t('report2.also')} placeholder={t('report2.alsoPlaceholder')} value={also} onChange={(e) => setAlso(e.target.value)} />
              <div className="flex flex-col gap-1">
                <ChipGroup label={t('report2.kind')} options={KINDS.map((k) => ({ value: k, label: t(`report2.kinds.${k}`) }))} value={kind} onChange={setKind} />
                {touched && !kind ? (
                  <span role="alert" className="text-[13px] font-semibold text-danger-600">
                    {t('report2.needKind')}
                  </span>
                ) : null}
              </div>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-bold">{t('report2.story')}</span>
                <textarea
                  rows={3}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  className="resize-y rounded-2xl border border-line bg-white p-4 text-[15px] outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </label>
              <Button variant="secondary" icon={<ImagePlus size={18} aria-hidden />} onClick={() => fileRef.current?.click()} className="self-start">
                {file ?? t('report2.screenshot')}
              </Button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
              {failure ? (
                <p role="alert" className="m-0 rounded-2xl bg-caution-100 px-4 py-3 text-sm font-semibold text-caution-700">
                  {t(failure)}
                </p>
              ) : null}
              <Button type="submit" size="lg" block disabled={busy}>
                {t('report2.send')}
              </Button>
              <p className="m-0 flex items-center gap-2 text-xs text-ink-muted">
                <ShieldCheck size={14} aria-hidden />
                {t('report2.private')}
              </p>
            </form>
          </Card>
        )}
        <Card className="flex flex-col gap-1">
          <h2 className="m-0 mb-2 text-base font-extrabold">{t('report2.most')}</h2>
          <ol className="m-0 list-none p-0">
            {shownList.map((r) => (
              <li key={r.what} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <span className="font-display w-12 shrink-0 text-xl font-extrabold text-danger-600">{r.count}</span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold">{r.what}</span>
                  <span className="text-xs text-ink-muted">{t(`report2.target.${r.target}`)} · {t(`report2.kinds.${r.kind}`)}
                    {r.count >= SCAM_FROM ? null : ` · ${t('scamLabel.notConfirmed')}`}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}
