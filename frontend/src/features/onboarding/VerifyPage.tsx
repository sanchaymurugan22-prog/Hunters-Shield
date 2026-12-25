import { MailCheck, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BackLink, Button, IconTile, StepProgress } from '../../components/ui'
import { getAuthClient } from '../account/auth'
import { getSession, setupStep, updateSession, useSession } from '../session/session'
import { readDraft } from './draft'

const RESEND_AFTER = 42

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/**
 * Proves the email belongs to them. Firebase sends a link; once it is opened,
 * "I've opened the link" moves on. On the device demo there is no email: one tap verifies.
 */
export function VerifyPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const session = useSession()
  const email = session.email ?? readDraft().email ?? ''
  const client = getAuthClient()
  const [wait, setWait] = useState(RESEND_AFTER)
  const [resent, setResent] = useState(false)
  const [notYet, setNotYet] = useState(false)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const check = async () => {
    setChecking(true)
    setNotYet(false)
    const ok = await client.refreshVerified().catch(() => false)
    setChecking(false)
    if (!ok) return setNotYet(true)
    updateSession({ verified: true })
    void navigate(setupStep(getSession()), { replace: true })
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex items-center gap-4 pr-[124px] lg:pr-0">
        <BackLink to="/signup" />
        <StepProgress step={2} total={5} />
      </div>
      <IconTile size="lg" className="size-18 rounded-[22px]">
        <MailCheck size={34} />
      </IconTile>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[28px] font-extrabold">{t('confirmEmail.title')}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">
          {client.mode === 'cloud' ? t('verify.linkSent') : t('verify.deviceBody')} <strong className="text-ink">{email}</strong>.{' '}
          <Link to="/signup" className="font-semibold text-blue-600 no-underline">
            {t('verify.change')}
          </Link>
        </p>
        {client.mode === 'cloud' ? <p className="m-0 text-sm text-ink-muted">{t('verify.spam')}</p> : null}
      </div>

      {client.mode === 'cloud' ? (
        <div className="flex items-center justify-between">
          <span className="text-sm text-ink-muted" aria-live="polite">
            {wait > 0 ? (
              <>
                {t('verify.resendIn')} <strong className="text-ink">{mmss(wait)}</strong>
              </>
            ) : resent ? (
              t('verify.resent')
            ) : null}
          </span>
          <Button
            variant="ghost"
            disabled={wait > 0}
            onClick={() => {
              void client.sendVerification().catch(() => {})
              setResent(true)
              setWait(RESEND_AFTER)
            }}
          >
            {t('verify.resend')}
          </Button>
        </div>
      ) : null}

      {notYet ? (
        <p role="alert" className="m-0 rounded-2xl bg-caution-100 px-4 py-3 text-sm font-semibold text-caution-700">
          {t('verify.notYet')}
        </p>
      ) : null}

      <div className="flex gap-3 rounded-2xl bg-surface-soft px-4 py-3.5">
        <ShieldAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
        <p className="m-0 text-[13px] leading-[19px] text-[#3b4458]">{t('verify.warning')}</p>
      </div>

      <Button size="lg" block disabled={checking} onClick={() => void check()}>
        {client.mode === 'cloud' ? t('verify.opened') : t('verify.submit')}
      </Button>
    </div>
  )
}
