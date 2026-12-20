import { Copy, HeartHandshake, Lock, Share2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Badge, Button, ButtonLink, Card, PageHeader, Toggle } from '../../components/ui'
import { rupees } from '../../lib/format'
import { GUARDIAN, HELD_PAYMENT, PROTECTED } from './data'

const INVITE_LINK = 'https://hunters-shield.web.app/join/meena-7Q2K'

/** The people who protect me, and the people I protect. Nobody can see a balance or move money. */
export function FamilyGuardianPage() {
  const { t } = useTranslation()
  const [rules, setRules] = useState({ alertScam: true, approveHolds: true, bigPayments: false, seeReport: true })
  const [copied, setCopied] = useState(false)
  const toggle = (k: keyof typeof rules) => (v: boolean) => setRules((r) => ({ ...r, [k]: v }))
  const inviteText = t('family.inviteText', { link: INVITE_LINK })

  const copy = async () => {
    await navigator.clipboard?.writeText(INVITE_LINK).catch(() => {})
    setCopied(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('nav.familyGuardian')}
        subtitle={t('family.subtitle')}
        backTo="/"
        actions={
          <span className="hidden lg:block">
            <ButtonLink to="#invite" variant="secondary" icon={<UserPlus size={18} aria-hidden />}>
              {t('family.invite')}
            </ButtonLink>
          </span>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <div className="flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-4">
            <h2 className="m-0 text-base font-extrabold">{t('family.protectsMe')}</h2>
            <div className="flex items-center gap-3">
              <Avatar name={GUARDIAN.name} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-extrabold">{GUARDIAN.name}</span>
                <span className="truncate text-sm text-ink-muted">
                  {t(`family.relation.${GUARDIAN.relation}`)} · {GUARDIAN.city} · {GUARDIAN.phone}
                </span>
              </span>
              <Badge tone="safe" dot>
                {t('family.active')}
              </Badge>
            </div>
            <div className="flex flex-col divide-y divide-line rounded-2xl border border-line px-4">
              <Toggle label={t('family.rule.alertScam')} checked={rules.alertScam} onChange={toggle('alertScam')} />
              <Toggle label={t('family.rule.approveHolds')} checked={rules.approveHolds} onChange={toggle('approveHolds')} />
              <Toggle label={t('family.rule.bigPayments', { amount: rupees(10000) })} checked={rules.bigPayments} onChange={toggle('bigPayments')} />
              <Toggle label={t('family.rule.seeReport')} checked={rules.seeReport} onChange={toggle('seeReport')} />
            </div>
            <p className="m-0 flex items-start gap-2 text-sm text-ink-muted">
              <Lock size={16} aria-hidden className="mt-0.5 shrink-0" />
              {t('family.neverSee', { name: GUARDIAN.short })}
            </p>
          </Card>
          <Card padding="lg" className="flex flex-col gap-4">
            <h2 className="m-0 text-base font-extrabold">{t('family.iProtect')}</h2>
            <div className="flex items-center gap-3">
              <Avatar name={PROTECTED.name} />
              <span className="flex flex-1 flex-col">
                <span className="font-extrabold">
                  {PROTECTED.short} ({PROTECTED.name})
                </span>
                <span className="text-sm text-ink-muted">{t(`family.relation.${PROTECTED.relation}`)} · {t('family.since', { month: 'Oct' })}</span>
              </span>
            </div>
            <dl className="m-0 grid grid-cols-3 gap-3">
              {(['safe', 'warnings', 'scams'] as const).map((k) => (
                <div key={k} className="rounded-2xl bg-surface-soft p-3 text-center">
                  <dd className="font-money m-0 text-2xl font-semibold">{PROTECTED[k]}</dd>
                  <dt className="text-xs text-ink-muted">{t(`family.stat.${k}`)}</dt>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ffd9b5] bg-caution-100 p-4">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-extrabold text-caution-700">{t('family.waiting')}</span>
                <span className="text-sm text-ink-muted">
                  {t('family.waitingDetail', { amount: rupees(HELD_PAYMENT.amount), minutes: HELD_PAYMENT.holdMinutes - HELD_PAYMENT.heldMinutesAgo })}
                </span>
              </span>
              <ButtonLink to="/family/alert">{t('family.review')}</ButtonLink>
            </div>
          </Card>
        </div>
        <Card id="invite" padding="lg" className="flex scroll-mt-6 flex-col gap-4 self-start">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <HeartHandshake size={24} aria-hidden />
          </span>
          <h2 className="m-0 text-lg font-extrabold">{t('family.inviteTitle')}</h2>
          <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('family.inviteBody')}</p>
          <ButtonLink to={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noreferrer" block icon={<Share2 size={18} aria-hidden />}>
            {t('family.whatsapp')}
          </ButtonLink>
          <Button variant="secondary" block icon={<Copy size={18} aria-hidden />} onClick={() => void copy()}>
            {copied ? t('family.copied') : t('family.copyLink')}
          </Button>
        </Card>
      </div>
    </div>
  )
}
