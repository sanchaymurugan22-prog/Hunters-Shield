import { FileLock2, Gauge, Landmark, LogOut, Pencil, QrCode, Settings, ShieldCheck, Smartphone, Store, Users, Wrench, Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Avatar, Badge, Button, ButtonLink, Card } from '../../components/ui'
import { LANGUAGE_NAMES } from '../../i18n/languageNames'
import type { LanguageCode } from '../../i18n'
import { rupees } from '../../lib/format'
import { logOut as endSession } from '../account/sync'
import { useFamily } from '../account/community'
import { DEMO_UID } from '../account/ledger'
import { PAY_APPS, useApps } from '../account/apps'
import { bankOf, useAccount } from '../account/useAccount'
import { LinkRow, SectionTitle } from './SettingsRow'

export function ProfilePage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const account = useAccount()
  const name = account.name
  const apps = useApps(account.uid)
  const connected = PAY_APPS.filter((a) => apps.upi[a.id]).map((a) => a.name || t('apps.other'))
  const lang = LANGUAGE_NAMES[(i18n.resolvedLanguage ?? 'en') as LanguageCode] ?? 'English'

  const isDemo = account.uid === DEMO_UID
  const family = useFamily()
  const stopped = account.payments.filter((p) => p.status === 'stopped')
  const stats = [
    { key: 'saved', value: rupees(isDemo ? 48000 : stopped.reduce((n, p) => n + p.amount, 0)) },
    { key: 'checked', value: isDemo ? '412' : String(account.payments.length) },
    { key: 'stopped', value: isDemo ? '3' : String(stopped.length) },
    { key: 'family', value: t('profile.people', { count: isDemo ? 2 : (family?.protecting.length ?? 0) }) },
  ]

  const logOut = async () => {
    await endSession()
    void navigate('/start', { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <Card padding="lg" className="flex flex-col items-center gap-4 text-center lg:flex-row lg:text-left">
        <Avatar name={name} size="lg" />
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="m-0 text-2xl font-extrabold">{name}</h1>
          <span className="text-sm text-ink-muted">
            {account.upiId}
            {isDemo ? <span className="hidden lg:inline"> · +91 98•••• {account.last4} · Coimbatore</span> : null}
          </span>
          <span className="mt-1 flex flex-wrap justify-center gap-2 lg:justify-start">
            <Badge tone="safe" dot>
              {isDemo ? t('profile.protectedFor', { count: 214 }) : t('shell.protectionOn')}
            </Badge>
            {isDemo ? <Badge tone="info">{t('profile.level')}</Badge> : null}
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
            <LinkRow to="/setup/accounts" icon={Landmark} label={t('profile.banks')} value={account.accounts.map((a) => `${bankOf(a.bankCode).label} ••${a.last4}`).join(', ')} />
            <LinkRow to="/settings/apps" icon={Smartphone} label={t('apps.title')} value={connected.length ? connected.join(', ') : t('apps.none')} />
            <LinkRow to="/receive" icon={QrCode} label={t('profile.myQr')} value={account.upiId} />
            <LinkRow to="/family" icon={Users} label={t('nav.familyGuardian')} value={isDemo ? t('profile.familyValue') : undefined} />
            <LinkRow to="/settings/limits" icon={Gauge} label={t('limits.title')} value={t('profile.limitsValue')} />
            <LinkRow to="/evidence" icon={FileLock2} label={t('evidence.title')} value={isDemo ? t('profile.evidenceValue', { count: 3 }) : undefined} />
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
      <Button variant="secondary" size="lg" icon={<LogOut size={18} aria-hidden />} onClick={() => void logOut()} className="self-center text-danger-600 lg:self-start">
        {t('shell.logOut')}
      </Button>
    </div>
  )
}
