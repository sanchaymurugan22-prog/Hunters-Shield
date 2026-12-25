import { CircleCheck, ExternalLink, FileText, Landmark, Lock, Pencil, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Badge, Button, ButtonLink, Card, PageHeader, Toggle } from '../../components/ui'
import { localeFor, rupees } from '../../lib/format'
import { writeComplaintAi } from '../../lib/agents'
import { useAccount } from '../account/useAccount'
import { useEvidence } from '../account/community'
import { CASE, EVIDENCE, GUARDIAN } from '../family/data'
import { findCase, type MyCase } from './myCase'

const PORTAL = 'https://cybercrime.gov.in/'

/**
 * The complaint Hunter's Shield wrote from the call and payment details. The person reads it,
 * can change any word, and sends it themselves: nothing is ever filed automatically.
 */
export function ComplaintPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const account = useAccount()
  const [mine] = useState(() => findCase(account.payments, params.get('payment')))
  if (mine) return <Complaint mine={mine} />
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('complaint.noneTitle')} subtitle={t('complaint.noneBody')} backTo="/recovery" crumbs={[{ label: t('nav.recovery'), to: '/recovery' }]} />
      <ButtonLink to="/recovery" size="lg" className="self-start">
        {t('complaint.nonePick')}
      </ButtonLink>
    </div>
  )
}

function Complaint({ mine }: { mine: MyCase }) {
  const { t, i18n } = useTranslation()
  const [params] = useSearchParams()
  const forBank = params.get('to') === 'bank'
  const account = useAccount()
  const [editing, setEditing] = useState(false)
  const evidence = useEvidence()
  const when = (iso: string) => new Date(iso).toLocaleString(localeFor(i18n.resolvedLanguage ?? 'en'), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  const amount = mine.amount % 1 ? rupees(mine.amount, { paise: true }) : rupees(mine.amount)
  const kind = t(mine.kind === 'arrest' ? 'complaint.typeValue' : mine.kind === 'paid' ? 'complaint.typePaid' : 'complaint.typeStopped')
  const [story, setStory] = useState(() => {
    const facts = { when: when(mine.start), amount, upi: mine.upi, caller: mine.caller, ref: mine.ref }
    const parts = [
      t(
        mine.kind === 'arrest' ? 'complaint.story' : mine.kind === 'paid' ? 'complaint.storyPaid' : mine.onCall ? 'complaint.storyCall' : 'complaint.storyStopped',
        facts,
      ),
    ]
    if (mine.ref) parts.push(t('complaint.storyRef', facts))
    if (mine.said.length) parts.push(t('complaint.storySaid', { said: mine.said.join(' ') }))
    return parts.join(' ')
  })
  const [send, setSend] = useState({ portal: !forBank, bank: true, family: true })
  const [sent, setSent] = useState(false)
  const [writing, setWriting] = useState(false)
  const [aiNote, setAiNote] = useState<string | null>(null)

  const rewrite = async () => {
    setWriting(true)
    setAiNote(null)
    const out = await writeComplaintAi({
      kind,
      when: when(mine.start),
      amount: mine.amount,
      caller: mine.caller ?? '',
      upi: mine.upi,
      stopped: mine.kind !== 'paid',
      notes: story,
      language: i18n.resolvedLanguage ?? 'en',
    })
    if (out?.by === 'ai') setStory(out.text)
    else setAiNote(t('complaint.aiOff'))
    setWriting(false)
  }
  const files: readonly { name: string }[] = mine.sample ? EVIDENCE[0].files : evidence.slice(0, 5)

  const rows: [string, string][] = [
    ['complainant', mine.sample ? `${account.name}, ${CASE.city}` : account.name],
    ['type', kind],
    ['when', mine.end ? `${when(mine.start)} – ${when(mine.end)}` : when(mine.start)],
    ['amount', t(mine.kind === 'paid' ? 'complaint.amountPaid' : 'complaint.amountValue', { amount })],
    ...(mine.caller ? ([['caller', mine.caller]] as [string, string][]) : []),
    ['upi', mine.upi],
  ]

  const submit = async () => {
    const text = [...rows.map(([k, v]) => `${t(`complaint.field.${k}`)}: ${v}`), '', story].join('\n')
    await navigator.clipboard?.writeText(text).catch(() => {})
    if (send.portal) window.open(PORTAL, '_blank', 'noopener')
    setSent(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('complaint.title')}
        subtitle={t('complaint.subtitle')}
        backTo="/recovery"
        crumbs={[{ label: t('nav.recovery'), to: '/recovery' }]}
        actions={<Badge tone={sent ? 'safe' : 'caution'}>{sent ? t('complaint.sentBadge') : t('complaint.notSent')}</Badge>}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
        <Card padding="lg" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-extrabold tracking-[0.6px] text-ink-muted">{t('complaint.heading')}</span>
            <Button variant="ghost" icon={<Pencil size={16} aria-hidden />} onClick={() => setEditing((e) => !e)}>
              {editing ? t('complaint.doneEditing') : t('complaint.edit')}
            </Button>
          </div>
          <dl className="m-0 grid gap-x-6 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 border-b border-line py-2.5">
                <dt className="text-[13px] text-ink-muted">{t(`complaint.field.${k}`)}</dt>
                <dd className="m-0 font-bold break-all">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2">
            <span className="text-[13px] text-ink-muted">{t('complaint.what')}</span>
            {editing ? (
              <textarea
                aria-label={t('complaint.what')}
                rows={7}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                className="resize-y rounded-2xl border border-blue-500 bg-white p-4 text-[15px] leading-6 outline-none focus:ring-4 focus:ring-blue-100"
              />
            ) : (
              <p className="m-0 rounded-2xl bg-surface-soft p-4 text-[15px] leading-6">{story}</p>
            )}
            <span className="text-xs text-ink-muted">{t('complaint.written')}</span>
            <Button variant="ghost" icon={<Sparkles size={16} aria-hidden />} disabled={writing} onClick={() => void rewrite()} className="self-start">
              {writing ? t('complaint.aiWriting') : t('complaint.aiRewrite')}
            </Button>
            {aiNote ? <span className="text-xs font-semibold text-caution-700">{aiNote}</span> : null}
          </div>
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-sm font-bold">
              <Lock size={16} aria-hidden className="text-safe-600" />
              {files.length ? t('complaint.evidence', { count: files.length }) : t('complaint.noEvidence')}
            </span>
            <div className="flex flex-wrap gap-2">
              {files.map((f, i) => (
                <span key={`${f.name}-${i}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold">
                  <FileText size={15} aria-hidden className="text-blue-600" />
                  {f.name}
                </span>
              ))}
            </div>
            {files.length ? (
              <span className="text-xs text-ink-muted">{t('complaint.sealed')}</span>
            ) : (
              <ButtonLink to="/evidence" variant="ghost" className="self-start">
                {t('evidence.add')}
              </ButtonLink>
            )}
          </div>
        </Card>
        <aside className="flex flex-col gap-4">
          {sent ? (
            <Card className="flex flex-col items-center gap-3 text-center" role="status">
              <CircleCheck size={44} aria-hidden className="text-safe-600" />
              <h2 className="m-0 text-xl font-extrabold">{t('complaint.sentTitle')}</h2>
              <p className="m-0 text-sm text-ink-muted">{t('complaint.sentBody')}</p>
              <a href={PORTAL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-bold text-blue-600 no-underline">
                {t('complaint.openPortal')}
                <ExternalLink size={15} aria-hidden />
              </a>
            </Card>
          ) : (
            <Card className="flex flex-col gap-1">
              <h2 className="m-0 mb-1 text-base font-extrabold">{t('complaint.sendTo')}</h2>
              <div className="flex flex-col divide-y divide-line">
                <Toggle label={t('complaint.to.portal')} description={t('complaint.to.portalSub')} checked={send.portal} onChange={(v) => setSend((s) => ({ ...s, portal: v }))} />
                <Toggle label={account.bank.name} description={t('complaint.to.bankSub')} checked={send.bank} onChange={(v) => setSend((s) => ({ ...s, bank: v }))} />
                <Toggle
                  label={t('complaint.to.family', { name: GUARDIAN.short })}
                  description={t('complaint.to.familySub')}
                  checked={send.family}
                  onChange={(v) => setSend((s) => ({ ...s, family: v }))}
                />
              </div>
              <Button size="lg" block className="mt-3" disabled={!send.portal && !send.bank && !send.family} onClick={() => void submit()}>
                {t('complaint.send')}
              </Button>
              <p className="m-0 mt-2 flex items-start gap-2 text-xs text-ink-muted">
                <ShieldCheck size={14} aria-hidden className="mt-0.5 shrink-0" />
                {t('complaint.autoOff')}
              </p>
            </Card>
          )}
          <Card className="hidden flex-col gap-2 lg:flex">
            <span className="flex items-center gap-2 text-sm font-bold">
              <Landmark size={16} aria-hidden className="text-blue-600" />
              {t('complaint.bankNote', { bank: account.bank.name })}
            </span>
            <span className="flex items-center gap-2 text-sm font-bold">
              <Users size={16} aria-hidden className="text-blue-600" />
              {t('complaint.familyNote', { name: GUARDIAN.short })}
            </span>
          </Card>
        </aside>
      </div>
    </div>
  )
}
