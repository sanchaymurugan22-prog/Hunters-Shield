import { MailCheck, ShieldAlert } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BackLink, Button, CodeInput, IconTile, StepProgress } from '../../components/ui'
import { SAMPLE_USER } from '../../lib/sample'
import { updateSession } from '../session/session'
import { readDraft } from './draft'

const RESEND_AFTER = 42

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export function VerifyPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const draft = readDraft()
  const email = draft.email ?? SAMPLE_USER.email
  const [code, setCode] = useState('')
  const [wait, setWait] = useState(RESEND_AFTER)
  const [resent, setResent] = useState(false)

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (code.length !== 6) return
    updateSession({ languageChosen: true, signedIn: true, setupDone: false, name: draft.name ?? SAMPLE_USER.name, email })
    void navigate('/setup/about-you')
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-7">
      <div className="flex items-center gap-4">
        <BackLink to="/signup" />
        <StepProgress step={2} total={4} />
      </div>
      <IconTile size="lg" className="size-18 rounded-[22px]">
        <MailCheck size={34} />
      </IconTile>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[28px] font-extrabold">{t('verify.title')}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">
          {t('verify.sentTo')} <strong className="text-ink">{email}</strong>.{' '}
          <Link to="/signup" className="font-semibold text-blue-600 no-underline">
            {t('verify.change')}
          </Link>
        </p>
      </div>

      <CodeInput value={code} onChange={setCode} label={t('verify.codeLabel')} />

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
            setResent(true)
            setWait(RESEND_AFTER)
          }}
        >
          {t('verify.resend')}
        </Button>
      </div>

      <div className="flex gap-3 rounded-2xl bg-surface-soft px-4 py-3.5">
        <ShieldAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
        <p className="m-0 text-[13px] leading-[19px] text-[#3b4458]">{t('verify.warning')}</p>
      </div>

      <Button type="submit" size="lg" block disabled={code.length < 6}>
        {t('verify.submit')}
      </Button>
    </form>
  )
}
