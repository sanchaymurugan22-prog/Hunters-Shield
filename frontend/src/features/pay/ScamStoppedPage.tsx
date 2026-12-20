import { Ban, BellRing, CircleCheck, FileCheck2, Lock, PhoneOff, Users } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ButtonLink, Card, StatusHero } from '../../components/ui'
import { rupees } from '../../lib/format'
import { SAMPLE_USER } from '../../lib/sample'
import { useSession } from '../session/session'
import { readPayment } from './draft'

const DONE = [
  { key: 'call', icon: PhoneOff },
  { key: 'payment', icon: Ban },
  { key: 'family', icon: BellRing },
  { key: 'evidence', icon: Lock },
  { key: 'list', icon: Users },
  { key: 'complaint', icon: FileCheck2 },
] as const

/** After a scam is stopped: relief first, then exactly what was done, then the one next step. */
export function ScamStoppedPage() {
  const { t } = useTranslation()
  const name = (useSession().name ?? SAMPLE_USER.name).split(' ')[0]
  const [draft] = useState(readPayment)
  const amount = draft?.amount ?? 48000
  const upi = draft?.upi ?? 'rbi.safe.acc@ybl'

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <StatusHero tone="safe" className="flex flex-col items-center gap-3 py-9 text-center">
        <span className="flex size-18 items-center justify-center rounded-full bg-white/20 ring-8 ring-white/10">
          <CircleCheck size={40} aria-hidden />
        </span>
        <h1 className="m-0 text-[28px] font-extrabold">{t('stopped.title', { name })}</h1>
        <p className="m-0 max-w-md text-[15px] opacity-95">{t('stopped.body', { amount: rupees(amount) })}</p>
      </StatusHero>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-3.5">
          <h2 className="m-0 text-base font-extrabold">{t('stopped.whatWeDid')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {DONE.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-safe-100 text-safe-600">
                  <Icon size={18} aria-hidden />
                </span>
                <span className="flex flex-col">
                  <span className="text-[15px] font-bold">{t(`stopped.done.${key}`)}</span>
                  <span className="text-[13px] text-ink-muted">{t(`stopped.doneDetail.${key}`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 text-base font-extrabold">{t('stopped.inShort')}</h2>
            <p className="m-0 text-sm leading-[22px] text-ink-muted">{t('stopped.story', { amount: rupees(amount) })}</p>
            <Link to="/school" className="text-sm font-bold text-blue-600 no-underline">
              {t('stopped.learn')}
            </Link>
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 text-base font-extrabold">{t('stopped.othersTitle')}</h2>
            <p className="m-0 text-sm leading-[22px] text-ink-muted">{t('stopped.othersBody', { upi })}</p>
          </Card>
          <p className="m-0 rounded-2xl border border-[rgb(242_96_12/0.25)] bg-caution-100 p-4 text-sm font-semibold">{t('stopped.again')}</p>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col gap-3">
        <ButtonLink to="/recovery/complaint" size="lg" block>
          {t('stopped.review')}
        </ButtonLink>
        <ButtonLink to="/" size="lg" variant="secondary" block>
          {t('stopped.home')}
        </ButtonLink>
      </div>
    </div>
  )
}
