import { CircleCheck, HeartHandshake, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { ButtonLink, Card } from '../../components/ui'
import { acceptInvite, hasCloudAccount, type JoinResult } from '../account/community'
import { useAccount } from '../account/useAccount'
import { useSession } from '../session/session'
import { rememberInvite } from './pendingInvite'

/** Opened from an invite link: makes this person a Family Guardian for whoever sent it. */
export function JoinFamilyPage() {
  const { t } = useTranslation()
  const { code = '' } = useParams()
  const session = useSession()
  const account = useAccount()
  const [result, setResult] = useState<JoinResult | 'working' | null>(null)
  const ready = session.signedIn && session.setupDone

  useEffect(() => {
    if (ready || !code) return
    rememberInvite(code)
  }, [ready, code])

  const accept = async () => {
    setResult('working')
    setResult(await acceptInvite(code, account.name).catch(() => 'notFound' as const))
  }

  return (
    <div className="bg-mesh flex min-h-dvh items-center justify-center p-5">
      <Card padding="lg" className="flex w-full max-w-md flex-col items-center gap-4 text-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
          <HeartHandshake size={30} aria-hidden />
        </span>
        <h1 className="m-0 text-2xl font-extrabold">{t('join.title')}</h1>
        <p className="m-0 text-[15px] text-ink-muted">{t('join.body')}</p>
        {result === 'joined' ? (
          <>
            <p role="status" className="m-0 flex items-center gap-2 font-bold text-safe-600">
              <CircleCheck size={20} aria-hidden />
              {t('join.done')}
            </p>
            <ButtonLink to="/family" block>
              {t('join.openFamily')}
            </ButtonLink>
          </>
        ) : !ready ? (
          <>
            <ButtonLink to="/signup" block>
              {t('join.create')}
            </ButtonLink>
            <ButtonLink to="/login" variant="secondary" block>
              {t('login.submit')}
            </ButtonLink>
          </>
        ) : !hasCloudAccount() ? (
          <p role="alert" className="m-0 flex items-start gap-2 text-sm font-semibold text-caution-700">
            <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0" />
            {t('join.needAccount')}
          </p>
        ) : (
          <>
            {result && result !== 'working' ? (
              <p role="alert" className="m-0 text-sm font-semibold text-danger-700">
                {t(`join.error.${result}`)}
              </p>
            ) : null}
            <button
              type="button"
              disabled={result === 'working'}
              onClick={() => void accept()}
              className="btn-primary h-14 w-full cursor-pointer rounded-2xl border-0 text-base font-bold disabled:opacity-60"
            >
              {t('join.accept')}
            </button>
          </>
        )}
      </Card>
    </div>
  )
}
