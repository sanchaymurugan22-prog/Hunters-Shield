import { Play } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { BackLink, Button, PasswordField, TextField } from '../../components/ui'
import { GoogleIcon } from './GoogleIcon'
import { AuthError, getAuthClient, type AuthUser } from '../account/auth'
import { profileLoaded } from '../account/ledger'
import { signedIn, startDemo, markSetupDone } from '../account/sync'
import { getSession, setupStep } from '../session/session'
import { fieldErrors, isEmail, loginSchema } from './validation'

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ id: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(() => ((location.state as { newPin?: boolean } | null)?.newPin ? t('lock.logInAgain') : null))
  const [busy, setBusy] = useState(false)

  const done = async (user: AuthUser) => {
    signedIn(user)
    // Someone who finished setup before (on any phone) doesn't do it again.
    if (user.verified && !getSession().setupDone && (await profileLoaded())?.setupDone) markSetupDone()
    const from = (location.state as { from?: string } | null)?.from
    const s = getSession()
    if (!user.verified) return void navigate('/verify', { replace: true })
    if (!s.setupDone) return void navigate(setupStep(s), { replace: true })
    void navigate(from && from !== '/start' ? from : '/', { replace: true })
  }

  const attempt = async (fn: () => Promise<AuthUser>) => {
    setBusy(true)
    setFailure(null)
    setNotice(null)
    try {
      await done(await fn())
    } catch (error) {
      setFailure(`authError.${error instanceof AuthError ? error.code : 'unknown'}`)
    } finally {
      setBusy(false)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = loginSchema.safeParse(form)
    if (!result.success) return setErrors(fieldErrors(result.error))
    if (!isEmail(form.id)) return setErrors({ id: 'form.error.email' })
    void attempt(() => getAuthClient().logIn(form.id.trim(), form.password))
  }

  const forgot = async () => {
    if (!isEmail(form.id)) return setErrors({ id: 'form.error.email' })
    await getAuthClient()
      .resetPassword(form.id.trim())
      .catch(() => {})
    setNotice(t('login.resetSent', { email: form.id.trim() }))
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <div className="lg:hidden">
        <BackLink to="/welcome" />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[28px] font-extrabold">{t('login.title')}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{t('login.body')}</p>
      </div>

      <Button variant="secondary" size="lg" block icon={<GoogleIcon />} onClick={() => void attempt(() => getAuthClient().logInWithGoogle())}>
        {t('login.google')}
      </Button>
      <div className="flex items-center gap-3 text-[13px] text-[#8a93a6]">
        <span className="h-px flex-1 bg-line" />
        {t('common.or')}
        <span className="h-px flex-1 bg-line" />
      </div>

      <TextField
        label={t('login.id')}
        placeholder="name@email.com"
        autoComplete="username"
        value={form.id}
        onChange={(e) => setForm({ ...form, id: e.target.value })}
        error={errors.id ? t(errors.id) : undefined}
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          label={t('login.password')}
          placeholder={t('login.passwordPlaceholder')}
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password ? t(errors.password) : undefined}
        />
        <button type="button" onClick={() => void forgot()} className="cursor-pointer self-end border-0 bg-transparent p-0 text-sm font-semibold text-blue-600">
          {t('login.forgot')}
        </button>
      </div>

      {failure ? (
        <p role="alert" className="m-0 rounded-2xl bg-danger-100 px-4 py-3 text-sm font-semibold text-danger-700">
          {t(failure)}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="m-0 rounded-2xl bg-safe-100 px-4 py-3 text-sm font-semibold text-safe-700">
          {notice}
        </p>
      ) : null}
      <Button type="submit" size="lg" block disabled={busy}>
        {t('login.submit')}
      </Button>
      <Button
        variant="secondary"
        size="lg"
        block
        icon={<Play size={18} aria-hidden />}
        onClick={() => {
          startDemo()
          void navigate('/', { replace: true })
        }}
      >
        {t('login.demo')}
      </Button>

      <p className="m-0 text-center text-[15px] text-ink-muted">
        {t('login.new')}{' '}
        <Link to="/signup" className="font-bold text-blue-600 no-underline">
          {t('login.create')}
        </Link>
      </p>
    </form>
  )
}
