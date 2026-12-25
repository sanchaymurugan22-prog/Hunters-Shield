import { BadgeCheck, CalendarClock, Flag, ShieldAlert, Store, UserX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Badge, ButtonLink, Card, PageHeader, StatusHero } from '../../components/ui'
import { rupees } from '../../lib/format'
import { UPI_REGISTRY } from '../../lib/sample'
import { useReports } from '../account/community'
import { ScamLabel } from '../shield/ScamLabel'

/** Compares what the QR says with what the bank says about that UPI ID. */
function checkQr(pa: string, pn: string | null, reported: number) {
  const record = UPI_REGISTRY[pa.toLowerCase()]
  const shown = pn?.trim() || null
  const nameMismatch = !!(record && shown && record.name.toLowerCase() !== shown.toLowerCase())
  const young = !!record && record.ageDays < 30
  return { record, shown, nameMismatch, young, reported, risky: nameMismatch || young || reported > 0 || !record }
}

/**
 * The step between scanning and paying. A fake sticker over a shop's real QR is common:
 * the QR shows the shop's name, but the money goes to someone else.
 */
export function QrCheckPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const pa = params.get('pa')
  const info = useReports(pa ?? '')
  if (!pa) return <Navigate to="/scan" replace />
  const pn = params.get('pn')
  const am = params.get('am')
  const c = checkQr(pa, pn, info.count)
  const shop = c.shown ?? pa
  const amountLink = `/pay/amount?to=${encodeURIComponent(pa)}${am ? `&am=${encodeURIComponent(am)}` : ''}`

  if (!c.risky && c.record) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <PageHeader title={t('qr.title')} backTo="/scan" crumbs={[{ label: t('nav.scan'), to: '/scan' }]} />
        <StatusHero tone="safe" className="flex flex-col gap-3">
          <span className="text-xs font-extrabold tracking-[0.8px] opacity-90">{t('qr.okTag')}</span>
          <h1 className="m-0 flex items-center gap-2.5 text-2xl font-extrabold">
            <BadgeCheck size={28} aria-hidden /> {t('qr.okTitle', { name: c.record.name })}
          </h1>
          <p className="m-0 text-sm opacity-90">{t('qr.okBody', { upi: pa })}</p>
          {am ? <span className="font-money text-3xl font-semibold">{rupees(Number(am))}</span> : null}
        </StatusHero>
        <ButtonLink to={amountLink} size="lg" block>
          {t('common.continue')}
        </ButtonLink>
      </div>
    )
  }

  const signs = [
    c.nameMismatch && { icon: UserX, text: t('qr.signName', { real: c.record!.name, shop }) },
    c.young && { icon: CalendarClock, text: t('qr.signAge', { count: c.record!.ageDays }) },
    c.reported > 0 && { icon: Flag, text: t('qr.signReported', { count: c.reported }) },
    !c.record && { icon: ShieldAlert, text: t('qr.signUnknown') },
  ].filter(Boolean) as { icon: typeof UserX; text: string }[]

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title={t('qr.title')} backTo="/scan" crumbs={[{ label: t('nav.scan'), to: '/scan' }]} />
      <StatusHero tone="caution" className="flex flex-col gap-3">
        <span className="text-xs font-extrabold tracking-[0.8px] opacity-90">{t('qr.warnTag')}</span>
        <h1 className="m-0 text-[26px] leading-8 font-extrabold">{t('qr.warnTitle', { shop })}</h1>
        <p className="m-0 text-[15px] opacity-95">{t('qr.warnBody')}</p>
      </StatusHero>
      <ScamLabel info={info} />
      <Card className="flex flex-col gap-4">
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {signs.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-[15px]">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-caution-100 text-caution-600">
                <Icon size={18} aria-hidden />
              </span>
              <span className="pt-1.5">{text}</span>
            </li>
          ))}
        </ul>
        <p className="m-0 flex gap-2.5 rounded-2xl bg-surface-soft p-3.5 text-sm">
          <Store size={18} aria-hidden className="mt-0.5 shrink-0 text-blue-600" />
          {t('qr.advice')}
        </p>
      </Card>
      <div className="flex flex-col gap-3">
        <ButtonLink to="/" size="lg" variant="safe" block>
          {t('qr.dontPay')}
        </ButtonLink>
        <ButtonLink to={amountLink} size="lg" variant="secondary" block>
          {t('qr.payAnyway')}
        </ButtonLink>
        <Link to={`/report-scam?upi=${encodeURIComponent(pa)}`} className="py-2 text-center text-sm font-bold text-danger-600 no-underline">
          {t('qr.report')}
        </Link>
      </div>
      {c.record ? (
        <p className="m-0 text-center text-xs text-ink-muted">
          <Badge tone="neutral">{pa}</Badge>
        </p>
      ) : null}
    </div>
  )
}
