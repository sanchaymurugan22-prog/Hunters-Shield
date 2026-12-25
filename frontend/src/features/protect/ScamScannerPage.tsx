import { AtSign, Image, Link2, MessageSquareText, Phone, QrCode, ScanSearch, Share2, ShieldCheck, Upload, Volume2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Badge, Button, Card, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { localeFor } from '../../lib/format'
import { parseUpiQr, qrDetector } from '../money/qr'
import { loadMessageModel, readMessage } from '../shield/message'
import { reportsFor } from '../account/community'
import { analyze, withModel, withReports, type ScanKind } from './analyze'
import { RECENT_CHECKS, rememberScam, SAMPLE_MESSAGE, saveScan, speak } from './scanStore'

const KINDS: { kind: ScanKind; icon: typeof Link2 }[] = [
  { kind: 'message', icon: MessageSquareText },
  { kind: 'link', icon: Link2 },
  { kind: 'screenshot', icon: Image },
  { kind: 'qr', icon: QrCode },
  { kind: 'upi', icon: AtSign },
  { kind: 'phone', icon: Phone },
]

const VERDICT_TONE = { scam: 'danger', suspicious: 'caution', safe: 'safe' } as const

/** Check a message, link, picture, QR code, UPI ID or phone number before acting on it. */
export function ScamScannerPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState<ScanKind>('message')
  const [text, setText] = useState(SAMPLE_MESSAGE)
  const [notice, setNotice] = useState<string | null>(null)
  const [reading, setReading] = useState<number | null>(null)
  /** True once the text box holds words read from a picture, so the person can correct them. */
  const [fromPicture, setFromPicture] = useState(false)
  const lang = localeFor(i18n.resolvedLanguage ?? 'en')

  const check = async (k: ScanKind, value: string) => {
    if (!value.trim()) return
    let result = analyze(k, value)
    if (k === 'message') {
      const model = await loadMessageModel()
      if (model) result = withModel(result, readMessage(model, value))
    }
    if (k === 'upi' || k === 'phone' || k === 'link') {
      const reports = await reportsFor(k, value)
      if (reports) result = withReports(result, reports)
    }
    if (result.verdict === 'scam') rememberScam()
    saveScan(result)
    void navigate('/scanner/result')
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void check(kind === 'screenshot' ? 'message' : kind, text)
  }
  const onFile = async (file: File | undefined) => {
    if (!file) return
    setNotice(null)
    if (kind === 'qr') {
      const detector = qrDetector()
      if (!detector) return setNotice(t('scan.noReader'))
      const [hit] = await detector.detect(await createImageBitmap(file)).catch(() => [])
      if (!hit) return setNotice(t('scan.noCodeInImage'))
      const qr = parseUpiQr(hit.rawValue)
      return void check(qr ? 'upi' : 'link', qr ? qr.pa : hit.rawValue)
    }
    // The picture is read here on the device and never uploaded.
    setReading(0)
    try {
      const { readPicture } = await import('../../lib/ocr')
      const words = await readPicture(file, i18n.resolvedLanguage ?? 'en', setReading)
      if (words.replace(/\W/g, '').length < 6) setNotice(t('scanner.noWords'))
      else {
        setText(words.slice(0, 2000))
        setFromPicture(true)
      }
    } catch {
      setNotice(t('scanner.readFailed'))
    } finally {
      setReading(null)
    }
  }

  const picks = kind === 'qr' || (kind === 'screenshot' && !fromPicture)
  const placeholder = t(`scanner.placeholder.${kind}`)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('nav.scamScanner')} subtitle={t('scanner.subtitle')} backTo="/" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <Card padding="lg" className="flex flex-col gap-5">
          <div role="tablist" aria-label={t('scanner.what')} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {KINDS.map(({ kind: k, icon: Icon }) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                onClick={() => {
                  setKind(k)
                  setText(k === 'message' ? SAMPLE_MESSAGE : '')
                  setNotice(null)
                  setFromPicture(false)
                }}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-xs font-bold transition',
                  kind === k ? 'bg-brand border-0 text-white shadow-[var(--shadow-cta)]' : 'border border-line bg-white text-ink hover:border-blue-500',
                )}
              >
                <Icon size={20} aria-hidden />
                {t(`scanner.kind.${k}`)}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {picks ? (
              <button
                type="button"
                disabled={reading !== null}
                onClick={() => fileRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#c5ccda] bg-surface-soft p-10 text-sm text-ink-muted hover:border-blue-500"
              >
                <Upload size={30} aria-hidden className="text-blue-600" />
                {reading !== null ? <span role="status">{t('scanner.reading', { percent: reading })}</span> : t(`scanner.pick.${kind}`)}
              </button>
            ) : (
              <label className="flex flex-col gap-2">
                <span className="text-sm font-bold">{t(fromPicture ? 'scanner.foundWords' : `scanner.label.${kind}`)}</span>
                {kind === 'message' || fromPicture ? (
                  <textarea
                    rows={5}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={placeholder}
                    className="resize-y rounded-2xl border border-line bg-white p-4 text-[15px] leading-6 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                ) : (
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={placeholder}
                    inputMode={kind === 'phone' ? 'tel' : 'url'}
                    autoCapitalize="none"
                    className="h-13 rounded-2xl border border-line bg-white px-4 text-base outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                )}
              </label>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => {
              void onFile(e.target.files?.[0])
              e.target.value = ''
            }} />
            {notice ? (
              <p role="status" className="m-0 text-sm font-semibold text-caution-700">
                {notice}
              </p>
            ) : null}
            {!picks ? (
              <div className="flex flex-wrap gap-3">
                <Button type="submit" size="lg" className="flex-1" icon={<ScanSearch size={20} aria-hidden />} disabled={!text.trim()}>
                  {t('scanner.check')}
                </Button>
                {kind === 'message' ? (
                  <Button variant="secondary" size="lg" icon={<Volume2 size={20} aria-hidden />} onClick={() => speak(text)}>
                    {t('scanner.readAloud')}
                  </Button>
                ) : null}
              </div>
            ) : null}
            <p className="m-0 flex items-center gap-2 text-xs text-ink-muted">
              <ShieldCheck size={14} aria-hidden />
              {t('scanner.private')}
            </p>
          </form>
        </Card>
        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('scanner.recent')}</h2>
            <ul className="m-0 list-none p-0">
              {RECENT_CHECKS.map((c) => (
                <li key={c.key} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-bold">{t(`scanner.recentItem.${c.key}`)}</span>
                    <span className="text-xs text-ink-muted">
                      {t(`scanner.kind.${c.kind}`)} · {new Date(c.date).toLocaleDateString(lang, { day: 'numeric', month: 'short' })}
                    </span>
                  </span>
                  <Badge tone={VERDICT_TONE[c.verdict]}>{t(`scanner.verdict.${c.verdict}`)}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="hidden flex-col gap-2 lg:flex">
            <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
              <Share2 size={18} aria-hidden className="text-blue-600" />
              {t('scanner.shareTitle')}
            </h2>
            <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('scanner.shareBody')}</p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
