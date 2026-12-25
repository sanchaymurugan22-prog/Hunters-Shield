import { BellRing, Check, CircleCheck, Copy, ExternalLink, FileText, Hash, Landmark, Lock, Mail, Pencil, Phone, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Badge, Button, ButtonLink, buttonClass, Card, PageHeader, Segmented, TextField } from '../../components/ui'
import { localeFor, rupees } from '../../lib/format'
import { writeComplaintAi } from '../../lib/agents'
import { useAccount } from '../account/useAccount'
import { alertFamily, useEvidence, useFamily } from '../account/community'
import { CASE, EVIDENCE, GUARDIAN } from '../family/data'
import { isEmail } from '../onboarding/validation'
import { caseId, mailLink, OFFICERS, PORTAL, saveFiling, TEST_ADDRESS, useFilings } from './filing'
import { findCase, isDemo, readReportCase, type MyCase } from './myCase'

/**
 * After a scam is stopped or reported, the complaint is already written here: from the payment details at once,
 * then in better words by the AI. Everything is filled in for the portal, for email and for the family, and the
 * person confirms each one. Nothing is ever filed by the app alone: a mistake must not become a police complaint.
 */
export function ComplaintPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const account = useAccount()
  const [mine] = useState(() => (params.get('report') ? readReportCase() : null) ?? findCase(account.payments, params.get('payment')))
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

const copyText = (text: string) => navigator.clipboard?.writeText(text).catch(() => {}) ?? Promise.resolve()

function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useTranslation()
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => setDone(false), 2000)
    return () => clearTimeout(timer)
  }, [done])
  return (
    <button
      type="button"
      aria-label={`${t('complaint.copy')}: ${label}`}
      onClick={() => void copyText(text).then(() => setDone(true))}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-0 bg-blue-100 text-blue-600"
    >
      {done ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
      <span role="status" className="sr-only">
        {done ? t('complaint.copied') : ''}
      </span>
    </button>
  )
}

function Step({ icon: Icon, title, body, done, children }: { icon: LucideIcon; title: string; body?: string; done?: boolean; children?: ReactNode }) {
  return (
    <li className="flex gap-3 border-b border-line py-4 last:border-0">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${done ? 'bg-safe-100 text-safe-600' : 'bg-blue-100 text-blue-600'}`}>
        {done ? <CircleCheck size={20} aria-hidden /> : <Icon size={18} aria-hidden />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className="flex flex-col">
          <span className="font-bold">{title}</span>
          {body ? <span className="text-sm leading-[21px] text-ink-muted">{body}</span> : null}
        </span>
        {children}
      </div>
    </li>
  )
}

function Complaint({ mine }: { mine: MyCase }) {
  const { t, i18n } = useTranslation()
  const [params] = useSearchParams()
  const account = useAccount()
  const [editing, setEditing] = useState(false)
  const evidence = useEvidence()
  const family = useFamily()
  const demo = isDemo()
  const id = caseId(mine)
  const filing = useFilings(account.uid)(id)
  const when = (iso: string) => new Date(iso).toLocaleString(localeFor(i18n.resolvedLanguage ?? 'en'), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  const amount = mine.amount % 1 ? rupees(mine.amount, { paise: true }) : rupees(mine.amount)
  const kind = t(mine.kind === 'arrest' ? 'complaint.typeValue' : mine.kind === 'paid' ? 'complaint.typePaid' : mine.kind === 'report' ? 'complaint.typeReport' : 'complaint.typeStopped')
  const [story, setStory] = useState(() => {
    const facts = { when: when(mine.start), amount, upi: mine.upi, caller: mine.caller, ref: mine.ref }
    const parts = [
      t(
        mine.kind === 'arrest' ? 'complaint.story' : mine.kind === 'paid' ? 'complaint.storyPaid' : mine.kind === 'report' ? 'complaint.storyReport' : mine.onCall ? 'complaint.storyCall' : 'complaint.storyStopped',
        facts,
      ),
    ]
    if (mine.ref) parts.push(t('complaint.storyRef', facts))
    if (mine.said.length) parts.push(t('complaint.storySaid', { said: mine.said.map((x) => x.replace(/[.\s]+$/, '')).join('. ') }))
    return parts.join(' ')
  })
  const [opened, setOpened] = useState({ call: false, portal: false, mail: false, family: false })
  const [who, setWho] = useState<'cell' | 'bank'>(params.get('to') === 'bank' ? 'bank' : 'cell')
  const [address, setAddress] = useState({ cell: demo ? TEST_ADDRESS : '', bank: demo ? TEST_ADDRESS : '' })
  const [badMail, setBadMail] = useState(false)
  const [number, setNumber] = useState('')
  /** Once the person changes a word, the AI never replaces their text without being asked. */
  const touched = useRef(false)
  const [writing, setWriting] = useState(false)
  const [aiNote, setAiNote] = useState<string | null>(null)

  const rewrite = async (asked: boolean) => {
    setWriting(true)
    setAiNote(null)
    const out = await writeComplaintAi({
      kind,
      when: when(mine.start),
      amount: mine.amount,
      caller: mine.caller ?? '',
      upi: mine.upi,
      stopped: mine.kind !== 'paid',
      notes: story.slice(0, 600),
      language: i18n.resolvedLanguage ?? 'en',
    })
    if (out?.by === 'ai' && (asked || !touched.current)) setStory(out.text)
    else if (asked) setAiNote(t('complaint.aiOff'))
    setWriting(false)
  }
  // The AI starts on its own, once. Until it answers, and if it can't, the draft above is complete already.
  const started = useRef(false)
  useEffect(() => {
    if (started.current || mine.sample) return
    started.current = true
    void rewrite(false)
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const files: readonly { name: string }[] = mine.sample ? EVIDENCE[0].files : evidence.slice(0, 5)

  const rows: [string, string][] = [
    ['complainant', mine.sample ? `${account.name}, ${CASE.city}` : account.name],
    ['type', kind],
    ['when', mine.end ? `${when(mine.start)} – ${when(mine.end)}` : when(mine.start)],
    ...(mine.amount ? ([['amount', t(mine.kind === 'paid' ? 'complaint.amountPaid' : 'complaint.amountValue', { amount })]] as [string, string][]) : []),
    ...(mine.caller ? ([['caller', mine.caller]] as [string, string][]) : []),
    [mine.kind === 'report' ? 'reported' : 'upi', mine.upi],
    ...(mine.ref ? ([['ref', mine.ref]] as [string, string][]) : []),
  ]

  const text = [...rows.map(([k, v]) => `${t(`complaint.field.${k}`)}: ${v}`), '', story].join('\n')
  const mark = (key: keyof typeof opened) => setOpened((o) => ({ ...o, [key]: true }))
  const openPortal = () => {
    void copyText(text)
    window.open(PORTAL, '_blank', 'noopener')
    mark('portal')
  }
  const openMail = () => {
    if (!isEmail(address[who])) return setBadMail(true)
    // Some email apps cut long text, so the whole complaint is on the clipboard too.
    void copyText(text)
    window.location.href = mailLink(address[who], t('complaint.mail.subject', { upi: mine.upi }), text)
    mark('mail')
  }
  // The demo has Arjun; a real account tells whoever protects it.
  const guardian = demo ? GUARDIAN.short : family?.guardians[0]?.toName
  const tellFamily = () => {
    void alertFamily(mine.kind === 'stopped' ? 'scamStopped' : 'warned', mine.amount, mine.name || mine.upi, family?.guardians.map((g) => g.to) ?? [], account.name).catch(() => {})
    mark('family')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('complaint.title')}
        subtitle={t('complaint.subtitle')}
        backTo="/recovery"
        crumbs={[{ label: t('nav.recovery'), to: '/recovery' }]}
        actions={<Badge tone={filing?.number ? 'safe' : 'caution'}>{filing?.number ? t('complaint.filed') : t('complaint.notSent')}</Badge>}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
        <Card padding="lg" className="flex flex-col gap-4 self-start">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-extrabold tracking-[0.6px] text-ink-muted">{t('complaint.heading')}</span>
            <Button variant="ghost" icon={<Pencil size={16} aria-hidden />} onClick={() => setEditing((e) => !e)}>
              {editing ? t('complaint.doneEditing') : t('complaint.edit')}
            </Button>
          </div>
          <dl className="m-0 grid gap-x-6 sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 border-b border-line py-2.5">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <dt className="text-[13px] text-ink-muted">{t(`complaint.field.${k}`)}</dt>
                  <dd className="m-0 font-bold break-words">{v}</dd>
                </div>
                <CopyButton text={v} label={t(`complaint.field.${k}`)} />
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2">
            <span className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-ink-muted">{t('complaint.what')}</span>
              <CopyButton text={story} label={t('complaint.what')} />
            </span>
            {editing ? (
              <textarea
                aria-label={t('complaint.what')}
                rows={7}
                value={story}
                onChange={(e) => {
                  touched.current = true
                  setStory(e.target.value)
                }}
                className="resize-y rounded-2xl border border-blue-500 bg-white p-4 text-[15px] leading-6 outline-none focus:ring-4 focus:ring-blue-100"
              />
            ) : (
              <p className="m-0 rounded-2xl bg-surface-soft p-4 text-[15px] leading-6">{story}</p>
            )}
            <span className="text-xs text-ink-muted">{t('complaint.written')}</span>
            <Button variant="ghost" icon={<Sparkles size={16} aria-hidden />} disabled={writing} onClick={() => void rewrite(true)} className="self-start">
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
          <Card className="flex flex-col">
            <h2 className="m-0 text-base font-extrabold">{t('complaint.steps')}</h2>
            <ol className="m-0 flex list-none flex-col p-0">
              {mine.kind === 'paid' ? (
                <Step icon={Phone} title={t('complaint.call.title')} body={t('complaint.call.body')} done={opened.call}>
                  <a href="tel:1930" onClick={() => mark('call')} className={buttonClass({ variant: 'danger', block: true })}>
                    <Phone size={18} aria-hidden />
                    {t('recovery.call')}
                  </a>
                </Step>
              ) : null}
              <Step icon={Landmark} title={t('complaint.portal.title')} body={t('complaint.portal.body')} done={opened.portal}>
                <Button block icon={<ExternalLink size={18} aria-hidden />} onClick={openPortal}>
                  {t('complaint.portal.go')}
                </Button>
              </Step>
              <Step icon={Mail} title={t('complaint.mail.title')} body={t('complaint.mail.body')} done={opened.mail}>
                <Segmented
                  label={t('complaint.mail.title')}
                  value={who}
                  onChange={(v) => {
                    setWho(v)
                    setBadMail(false)
                  }}
                  options={[
                    { value: 'cell', label: t('complaint.mail.cell') },
                    { value: 'bank', label: t('complaint.mail.bank') },
                  ]}
                />
                <TextField
                  label={t('complaint.mail.to')}
                  type="email"
                  value={address[who]}
                  readOnly={demo}
                  onChange={(e) => {
                    setAddress((a) => ({ ...a, [who]: e.target.value }))
                    setBadMail(false)
                  }}
                  hint={demo ? t('complaint.mail.test') : undefined}
                  error={badMail ? t('complaint.mail.need') : undefined}
                />
                {who === 'cell' && !demo ? (
                  <a href={OFFICERS} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 no-underline">
                    {t('complaint.mail.find')}
                    <ExternalLink size={15} aria-hidden />
                  </a>
                ) : null}
                <Button variant="secondary" block icon={<Mail size={18} aria-hidden />} onClick={openMail}>
                  {t('complaint.mail.go')}
                </Button>
              </Step>
              {guardian ? (
                <Step icon={BellRing} title={t('complaint.family.title', { name: guardian })} done={opened.family}>
                  {opened.family ? (
                    <span role="status" className="text-sm font-bold text-safe-600">
                      {t('recovery.told', { name: guardian })}
                    </span>
                  ) : (
                    <Button variant="secondary" block icon={<BellRing size={18} aria-hidden />} onClick={tellFamily}>
                      {t('recovery.alert', { name: guardian })}
                    </Button>
                  )}
                </Step>
              ) : null}
              <Step icon={Hash} title={t('complaint.number.title')} body={filing?.number ? undefined : t('complaint.number.body')} done={!!filing?.number}>
                {filing?.number ? (
                  <div role="status" className="flex flex-col gap-1 rounded-2xl bg-safe-100 p-3.5">
                    <span className="flex items-center justify-between gap-2 text-lg font-extrabold break-all">
                      {filing.number}
                      <CopyButton text={filing.number} label={t('complaint.number.label')} />
                    </span>
                    <span className="text-[13px] text-ink-muted">{t('complaint.number.saved', { date: when(filing.at) })}</span>
                    <a href={PORTAL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 no-underline">
                      {t('complaint.number.track')}
                      <ExternalLink size={15} aria-hidden />
                    </a>
                  </div>
                ) : (
                  <form
                    className="flex flex-col gap-2.5"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const clean = number.trim().slice(0, 40)
                      if (clean) saveFiling(account.uid, id, { number: clean, later: false })
                    }}
                  >
                    <TextField label={t('complaint.number.label')} value={number} maxLength={40} autoComplete="off" onChange={(e) => setNumber(e.target.value)} />
                    <Button type="submit" variant="secondary" block disabled={!number.trim()}>
                      {t('complaint.number.save')}
                    </Button>
                  </form>
                )}
              </Step>
            </ol>
          </Card>
          <Card className="flex flex-col gap-2.5 text-sm leading-[21px]">
            <span className="flex items-start gap-2 font-semibold">
              <ShieldCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-safe-600" />
              {t('complaint.autoOff')}
            </span>
            <span className="text-ink-muted">{t('complaint.practice')}</span>
          </Card>
        </aside>
      </div>
    </div>
  )
}
