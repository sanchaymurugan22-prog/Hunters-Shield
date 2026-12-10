import { Fingerprint } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BackLink, Button, PasswordField, TextField } from '../../components/ui'
import { GoogleIcon } from './GoogleIcon'
import { fieldErrors, loginSchema } from './validation'

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ id: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const result = loginSchema.safeParse(form)
    if (!result.success) return setErrors(fieldErrors(result.error))
    // Part A: screens only. Real Firebase sign-in is connected in step 13.
    void navigate('/')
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

      <Button variant="secondary" size="lg" block icon={<GoogleIcon />} onClick={() => void navigate('/')}>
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
        <Link to="/verify" state={{ reason: 'reset' }} className="self-end text-sm font-semibold text-blue-600 no-underline">
          {t('login.forgot')}
        </Link>
      </div>

      <Button type="submit" size="lg" block>
        {t('login.submit')}
      </Button>
      <Button
        variant="secondary"
        size="lg"
        block
        className="lg:hidden"
        icon={<Fingerprint size={20} aria-hidden />}
        onClick={() => void navigate('/')}
      >
        {t('login.fingerprint')}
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
