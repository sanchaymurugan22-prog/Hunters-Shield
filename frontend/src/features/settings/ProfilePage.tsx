import { FileLock2, Gauge, Landmark, LogOut, Pencil, QrCode, Settings, ShieldCheck, Store, Users, Wrench, Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Avatar, Badge, Button, ButtonLink, Card } from '../../components/ui'
import { LANGUAGE_NAMES } from '../../i18n/languageNames'
import type { LanguageCode } from '../../i18n'
import { rupees } from '../../lib/format'
import { SAMPLE_UPI_ID, SAMPLE_USER } from '../../lib/sample'
import { signOut, useSession } from '../session/session'
import { LinkRow, SectionTitle } from './SettingsRow'

export function ProfilePage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const session = useSession()
  const name = session.name ?? SAMPLE_USER.name
  const lang = LANGUAGE_NAMES[(i18n.resolvedLanguage ?? 'en') as LanguageCode] ?? 'English'

  const stats = [
    { key: 'saved', value: rupees(48000) },
    { key: 'checked', value: '412' },
    { key: 'reported', value: '3' },
    { key: 'family', value: t('profile.people', { count: 2 }) },
  ]

  const logOut = () => {
    signOut()
    void navigate('/start', { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <Card padding="lg" className="flex flex-col items-center gap-4 text-center lg:flex-row lg:text-left">
        <Avatar name={name} size="lg" />
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="m-0 text-2xl font-extrabold">{name}</h1>
          <span className="text-sm text-ink-muted">
            {SAMPLE_UPI_ID}
            <span className="hidden lg:inline"> · +91 98•••• {SAMPLE_USER.accountLast4} · Coimbatore</span>
          </span>
          <span className="mt-1 flex flex-wrap justify-center gap-2 lg:justify-start">
            <Badge tone="safe" dot>
              {t('profile.protectedFor', { count: 214 })}
            </Badge>
            <Badge tone="info">{t('profile.level')}</Badge>
          </span>
        </div>
        <Button variant="secondary" icon={<Pencil size={16} aria-hidden />} onClick={() => void navigate('/setup/about-you')} className="hidden lg:inline-flex">
          {t('profile.edit')}
        </Button>
      </Card>
      <dl className="m-0 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.key} className="flex flex-col gap-1">
            <dt className="text-[13px] text-ink-muted">{t(`profile.stat.${s.key}`)}</dt>
            <dd className="font-money m-0 text-2xl font-semibold">{s.value}</dd>
          </Card>
        ))}
      </dl>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <SectionTitle>{t('profile.account')}</SectionTitle>
          <Card className="flex flex-col divide-y divide-line py-1">
            <LinkRow to="/setup/link-bank" icon={Landmark} label={t('profile.banks')} value={t('profile.banksValue', { last4: SAMPLE_USER.accountLast4 })} />
            <LinkRow to="/receive" icon={QrCode} label={t('profile.myQr')} value={SAMPLE_UPI_ID} />
            <LinkRow to="/family" icon={Users} label={t('nav.familyGuardian')} value={t('profile.familyValue')} />
            <LinkRow to="/settings/limits" icon={Gauge} label={t('limits.title')} value={t('profile.limitsValue')} />
            <LinkRow to="/evidence" icon={FileLock2} label={t('evidence.title')} value={t('profile.evidenceValue', { count: 3 })} />
          </Card>
        </section>
        <section className="flex flex-col gap-2">
          <SectionTitle>{t('profile.app')}</SectionTitle>
          <Card className="flex flex-col divide-y divide-line py-1">
            <LinkRow to="/settings" icon={Settings} label={t('settings.title')} />
            <LinkRow to="/settings/privacy" icon={ShieldCheck} label={t('privacy.title')} />
            <LinkRow to="/language" icon={Languages} label={t('shell.language')} value={lang} />
            <LinkRow to="/shop" icon={Store} label={t('profile.shop')} value={t('profile.off')} />
            <LinkRow to="/demo" icon={Wrench} label={t('profile.demo')} badge={<Badge tone="caution">{t('profile.demoBadge')}</Badge>} />
          </Card>
          <ButtonLink to="/bank" variant="ghost" className="self-start">
            {t('profile.bankRoom')}
          </ButtonLink>
        </section>
      </div>
      <Button variant="secondary" size="lg" icon={<LogOut size={18} aria-hidden />} onClick={logOut} className="self-center text-danger-600 lg:self-start">
        {t('shell.logOut')}
      </Button>
    </div>
  )
}
