import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BackLink, Button, PasswordField, StepProgress, TextField } from '../../components/ui'
import { AuthError, getAuthClient } from '../account/auth'
import { saveProfile } from '../account/ledger'
import { signedIn } from '../account/sync'
import { saveDraft } from './draft'
import { GoogleIcon } from './GoogleIcon'
import { fieldErrors, normaliseMobile, signupSchema } from './validation'

export function SignupPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', mobile: '', email: '', password: '', agree: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value })
  const err = (field: string) => (errors[field] ? t(errors[field]) : undefined)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const result = signupSchema.safeParse(form)
    if (!result.success) return setErrors(fieldErrors(result.error))
    const name = form.name.trim()
    const email = form.email.trim()
    const mobile = normaliseMobile(form.mobile)
    saveDraft({ name, email, mobile })
    setBusy(true)
    setFailure(null)
    try {
      const user = await getAuthClient().signUp(name, email, form.password)
      signedIn(user)
      await saveProfile({ name, email, mobile, setupDone: false })
      void navigate('/verify')
    } catch (error) {
      setFailure(`authError.${error instanceof AuthError ? error.code : 'unknown'}`)
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    setFailure(null)
    try {
      const user = await getAuthClient().logInWithGoogle()
      signedIn(user)
      await saveProfile({ name: user.name, email: user.email })
      void navigate('/setup/about-you')
    } catch (error) {
      setFailure(`authError.${error instanceof AuthError ? error.code : 'unknown'}`)
    }
  }

  return (
    <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-6">
      <div className="flex items-center gap-4 pr-[124px] lg:pr-0">
        <BackLink to="/welcome" />
        <StepProgress step={1} total={5} />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[28px] font-extrabold">{t('signup.title')}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{t('signup.body')}</p>
      </div>

      <Button variant="secondary" size="lg" block icon={<GoogleIcon />} onClick={() => void google()}>
        {t('login.google')}
      </Button>

      <div className="flex flex-col gap-4">
        <TextField label={t('signup.name')} placeholder={t('signup.namePlaceholder')} autoComplete="name" value={form.name} onChange={set('name')} error={err('name')} />
        <TextField
          label={t('signup.mobile')}
          leading="+91"
          type="tel"
          inputMode="numeric"
          placeholder="98765 43210"
          autoComplete="tel-national"
          value={form.mobile}
          onChange={set('mobile')}
          error={err('mobile')}
        />
        <TextField label={t('signup.email')} type="email" placeholder="name@email.com" autoComplete="email" value={form.email} onChange={set('email')} error={err('email')} />
        <PasswordField
          label={t('signup.password')}
          placeholder={t('signup.passwordPlaceholder')}
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
          error={err('password')}
        />
        <div className="flex flex-col gap-1">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-5 text-ink-muted">
            <input
              type="checkbox"
              checked={form.agree}
              onChange={(e) => setForm({ ...form, agree: e.target.checked })}
              aria-invalid={errors.agree ? true : undefined}
              className="m-0 size-5 shrink-0 accent-blue-600"
            />
            <span>{t('signup.agree')}</span>
          </label>
          {errors.agree ? (
            <span role="alert" className="pl-8 text-[13px] font-semibold text-danger-600">
              {t(errors.agree)}
            </span>
          ) : null}
        </div>
      </div>

      {failure ? (
        <p role="alert" className="m-0 rounded-2xl bg-danger-100 px-4 py-3 text-sm font-semibold text-danger-700">
          {t(failure)}
        </p>
      ) : null}
      <Button type="submit" size="lg" block disabled={busy}>
        {t('signup.submit')}
      </Button>
      <p className="m-0 text-center text-[15px] text-ink-muted">
        {t('signup.have')}{' '}
        <Link to="/login" className="font-bold text-blue-600 no-underline">
          {t('login.submit')}
        </Link>
      </p>
    </form>
  )
}
