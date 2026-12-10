import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BackLink, Button, PasswordField, StepProgress, TextField } from '../../components/ui'
import { saveDraft } from './draft'
import { GoogleIcon } from './GoogleIcon'
import { fieldErrors, normaliseMobile, signupSchema } from './validation'

export function SignupPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', mobile: '', email: '', password: '', agree: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value })
  const err = (field: string) => (errors[field] ? t(errors[field]) : undefined)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = signupSchema.safeParse(form)
    if (!result.success) return setErrors(fieldErrors(result.error))
    saveDraft({ name: form.name.trim(), email: form.email.trim(), mobile: normaliseMobile(form.mobile) })
    void navigate('/verify')
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <BackLink to="/welcome" />
        <StepProgress step={1} total={4} />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[28px] font-extrabold">{t('signup.title')}</h1>
        <p className="m-0 text-[15px] leading-[22px] text-ink-muted">{t('signup.body')}</p>
      </div>

      <Button variant="secondary" size="lg" block icon={<GoogleIcon />} onClick={() => void navigate('/verify')}>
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

      <Button type="submit" size="lg" block>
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
