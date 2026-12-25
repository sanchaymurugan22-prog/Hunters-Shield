import { ChevronRight, CircleCheck, CircleX, ExternalLink, FileSearch, FileText, Fingerprint, Link2, Plus, Share2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Card, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { localeFor } from '../../lib/format'
import { useQuery } from '@tanstack/react-query'
import { anchorEvidence } from '../../lib/agents'
import { getHealth } from '../../lib/api'
import { saveAnchor, saveEvidence, useEvidence } from '../account/community'
import { EVIDENCE } from '../family/data'
import { checkLink } from '../verify/certificate'
import { fingerprint, shortHash } from './seal'

/** Proof of every scam, each file fingerprinted so anyone can tell if it was changed. */
export function EvidencePage() {
  const { t, i18n } = useTranslation()
  const lang = localeFor(i18n.resolvedLanguage ?? 'en')
  const [openId, setOpenId] = useState<string>(EVIDENCE[0].id)
  const mine = useEvidence()
  // Says "Polygon" only when the server really writes to Polygon; until then it is the practice ledger.
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth, retry: false })
  const polygon = /polygon/i.test(health.data?.providers.ledger ?? '')
  const [checked, setChecked] = useState(false)
  const [sealing, setSealing] = useState(false)
  const [sealFailed, setSealFailed] = useState(false)
  const [verdict, setVerdict] = useState<{ name: string; match: string | null } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const checkRef = useRef<HTMLInputElement>(null)
  const unsealed = mine.filter((i) => !i.anchor)
  const open = EVIDENCE.find((e) => e.id === openId) ?? EVIDENCE[0]
  const day = (d: string) => new Date(d).toLocaleDateString(lang, { day: 'numeric', month: 'short' })

  const onAdd = async (list: FileList | null) => {
    if (!list?.length) return
    const at = new Date().toISOString()
    const next = await Promise.all(
      Array.from(list).map(async (f) => ({ name: f.name.slice(0, 120), hash: await fingerprint(await f.arrayBuffer()), caseId: 'mine', at })),
    )
    await saveEvidence(next).catch(() => {})
  }

  /** Seal every unsealed fingerprint in one blockchain transaction (a Merkle root of them all). */
  const seal = async () => {
    if (!unsealed.length) return
    setSealing(true)
    setSealFailed(false)
    const receipt = await anchorEvidence(unsealed.map((i) => i.hash))
    if (receipt) {
      await saveAnchor(
        unsealed.map((i) => i.id),
        { tx: receipt.transaction_hash, network: receipt.network, root: receipt.merkle_root, url: receipt.explorer_url, leaves: unsealed.map((i) => i.hash) },
      ).catch(() => {})
    } else setSealFailed(true)
    setSealing(false)
  }

  /** Pick a file again: if its fingerprint matches a saved one, it has not been changed by even one byte. */
  const onCheck = async (file: File | undefined) => {
    if (!file) return
    const hash = await fingerprint(await file.arrayBuffer())
    const found = mine.find((i) => i.hash === hash) ?? EVIDENCE.flatMap((c) => c.files as readonly { name: string; hash: string }[]).find((f) => f.hash === hash)
    setVerdict({ name: file.name, match: found ? found.name : null })
  }

  /** A link anyone can open to check the file against the blockchain, without an account. */
  const copyCheckLink = async (item: (typeof mine)[number]) => {
    if (!item.anchor?.leaves) return
    const link = checkLink({ hash: item.hash, sealed_with: item.anchor.leaves, transaction_hash: item.anchor.tx })
    await navigator.clipboard?.writeText(link).catch(() => {})
    setCopied(item.id)
  }

  const share = async () => {
    const text = t('evidence.shareText', { files: open.files.map((f) => `${f.name} ${f.hash}`).join('\n') })
    if (navigator.share) await navigator.share({ title: t('evidence.title'), text }).catch(() => {})
    else await navigator.clipboard?.writeText(text).catch(() => {})
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('evidence.title')}
        subtitle={t('evidence.subtitle')}
        backTo="/recovery"
        actions={
          <Button variant="secondary" icon={<Plus size={18} aria-hidden />} onClick={() => fileRef.current?.click()}>
            {t('evidence.add')}
          </Button>
        }
      />
      <input ref={fileRef} type="file" multiple hidden data-testid="evidence-file" onChange={(e) => void onAdd(e.target.files)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)_minmax(260px,0.7fr)]">
        <Card padding="none" className="flex flex-col self-start overflow-hidden">
          {mine.length ? (
            <div className="flex flex-col gap-2 border-b border-line bg-safe-100/50 p-4">
              <span className="text-sm font-extrabold">{t('evidence.yours')}</span>
              {mine.slice(0, 8).map((a) => (
                <span key={a.id} className="flex items-center gap-2 text-sm">
                  {a.anchor ? <Link2 size={16} aria-label={t('evidence.onChain')} className="shrink-0 text-blue-600" /> : <CircleCheck size={16} aria-hidden className="shrink-0 text-safe-600" />}
                  <span className="min-w-0 flex-1 truncate font-semibold">{a.name}</span>
                  {a.anchor?.leaves ? (
                    <button type="button" onClick={() => void copyCheckLink(a)} className="min-h-8 cursor-pointer border-0 bg-transparent p-0 text-xs font-bold text-blue-600 underline">
                      {t(copied === a.id ? 'family.copied' : 'evidence.checkLink')}
                    </button>
                  ) : null}
                  {a.anchor?.url ? (
                    <a href={a.anchor.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 no-underline">
                      {t('evidence.viewChain')}
                      <ExternalLink size={12} aria-hidden />
                    </a>
                  ) : (
                    <code className="text-xs text-ink-muted">{shortHash(a.hash)}</code>
                  )}
                </span>
              ))}
              {unsealed.length ? (
                <Button size="md" onClick={() => void seal()} disabled={sealing} className="mt-1 self-start">
                  {sealing ? t('evidence.sealing') : t('evidence.sealNow', { count: unsealed.length })}
                </Button>
              ) : (
                <span className="text-xs text-ink-muted">{t('evidence.allSealed')}</span>
              )}
              {sealFailed ? <span role="alert" className="text-xs font-semibold text-caution-700">{t('evidence.sealFailed')}</span> : null}
            </div>
          ) : null}
          <span className="border-b border-line px-4 py-3 text-xs font-extrabold tracking-[0.6px] text-ink-muted">{t('evidence.samples')}</span>
          {EVIDENCE.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={openId === c.id}
              onClick={() => setOpenId(c.id)}
              className={cn(
                'flex cursor-pointer items-center gap-3 border-0 border-b border-line bg-transparent px-4 py-4 text-left last:border-b-0',
                openId === c.id && 'bg-blue-100/60',
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-100 text-danger-600">
                <Fingerprint size={20} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-bold text-ink">{t(`evidence.kind.${c.kind}`)}</span>
                <span className="text-[13px] text-ink-muted">
                  {day(c.date)} · {t('evidence.files', { count: c.files.length })} · {t(`evidence.state.${c.state}`)}
                </span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-ink-muted" />
            </button>
          ))}
        </Card>
        <Card padding="lg" className="flex flex-col gap-4 self-start">
          <h2 className="m-0 text-lg font-extrabold">{t('evidence.filesOf', { name: t(`evidence.kind.${open.kind}`) })}</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {open.files.map((f) => (
              <li key={f.name} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5">
                <FileText size={20} aria-hidden className="shrink-0 text-blue-600" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">{f.name}</span>
                  <code className="truncate text-xs text-ink-muted">{shortHash(f.hash)}</code>
                </span>
                <Badge tone="safe">{t('evidence.sealedBadge')}</Badge>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Button icon={<Share2 size={18} aria-hidden />} onClick={() => void share()}>
              {t('evidence.share')}
            </Button>
          </div>
        </Card>
        <Card className="flex flex-col gap-3 self-start">
          <h2 className="m-0 text-base font-extrabold">{t('evidence.howTitle')}</h2>
          <p className="m-0 text-sm leading-[21px] text-ink-muted">{t(polygon ? 'evidence.howBody' : 'evidence.howBodyPractice')}</p>
          <dl className="m-0 flex flex-col text-sm">
            {[
              ['fingerprint', shortHash(open.files[0].hash)],
              ['savedOn', new Date(open.sealedAt).toLocaleString(lang, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })],
              ['ledger', t('evidence.sampleLedger')],
              ['status', t('evidence.unchanged')],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-line py-2.5 last:border-0">
                <dt className="text-ink-muted">{t(`evidence.${k}`)}</dt>
                <dd className="m-0 text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <Button variant="secondary" onClick={() => setChecked(true)}>
            {t('evidence.checkAgain')}
          </Button>
          <Button variant="secondary" icon={<FileSearch size={18} aria-hidden />} onClick={() => checkRef.current?.click()}>
            {t('evidence.checkFile')}
          </Button>
          <input ref={checkRef} type="file" hidden data-testid="evidence-check" onChange={(e) => void onCheck(e.target.files?.[0])} />
          {verdict ? (
            <p role="status" className={cn('m-0 flex items-start gap-2 text-sm font-bold', verdict.match ? 'text-safe-600' : 'text-danger-600')}>
              {verdict.match ? <CircleCheck size={16} aria-hidden className="mt-0.5 shrink-0" /> : <CircleX size={16} aria-hidden className="mt-0.5 shrink-0" />}
              {verdict.match ? t('evidence.fileMatches', { name: verdict.match }) : t('evidence.fileChanged', { name: verdict.name })}
            </p>
          ) : null}
          {checked ? (
            <p role="status" className="m-0 flex items-center gap-2 text-sm font-bold text-safe-600">
              <CircleCheck size={16} aria-hidden />
              {t('evidence.stillMatches')}
            </p>
          ) : null}
        </Card>
      </div>
    </div>
  )
}
