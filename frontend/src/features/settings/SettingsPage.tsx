import { CircleHelp, Fingerprint, Gauge, KeyRound, Languages, MonitorSmartphone, ShieldCheck, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, PageHeader, Segmented, Toggle } from '../../components/ui'
import { LANGUAGE_NAMES } from '../../i18n/languageNames'
import type { LanguageCode } from '../../i18n'
import { isAndroidApp, turnOnCallScreening } from '../../lib/native'
import { DEMO_UID } from '../account/ledger'
import { canUseBiometric, forgetBiometric, hasBiometric, turnOnBiometric } from '../session/biometric'
import { useSession } from '../session/session'
import { LinkRow, SectionTitle } from './SettingsRow'
import { updateSettings, useSettings, type Settings } from './settings'

/** Turns fingerprint or face unlock on or off on this phone. Shown only where the phone has one. */
function FingerprintToggle() {
  const { t } = useTranslation()
  const session = useSession()
  const uid = session.uid ?? DEMO_UID
  const [available, setAvailable] = useState(false)
  const [on, setOn] = useState(() => hasBiometric(uid))
  useEffect(() => {
    void canUseBiometric().then(setAvailable)
  }, [])
  if (!available || uid === DEMO_UID) return null
  const change = async (want: boolean) => {
    if (!want) {
      forgetBiometric(uid)
      return setOn(false)
    }
    setOn(await turnOnBiometric(uid, session.name ?? ''))
  }
  return <Toggle label={t('settings.fingerprint')} checked={on} onChange={(v) => void change(v)} />
}

/** How Hunter protects you. Every safe default is already on. */
export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const s = useSettings()
  const set = (k: keyof Settings) => (v: boolean) => updateSettings({ [k]: v })
  const lang = LANGUAGE_NAMES[(i18n.resolvedLanguage ?? 'en') as LanguageCode] ?? 'English'

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} backTo="/profile" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-2">
            <SectionTitle>{t('settings.guardian')}</SectionTitle>
            <Card className="flex flex-col divide-y divide-line py-1">
              <Toggle label={t('settings.stepIn')} description={t('settings.stepInSub')} checked={s.guardian} onChange={set('guardian')} />
              <Toggle
                label={t('settings.holdCalls')}
                description={t(isAndroidApp() ? 'settings.holdCallsApp' : 'settings.holdCallsSub')}
                checked={s.holdCalls}
                onChange={(v) => {
                  updateSettings({ holdCalls: v })
                  if (v) void turnOnCallScreening()
                }}
              />
              <Toggle label={t('settings.openComplaint')} description={t('settings.openComplaintSub')} checked={s.openComplaint} onChange={set('openComplaint')} />
              <div className="flex flex-col gap-2 py-4">
                <span className="font-bold">{t('settings.askLevel')}</span>
                <Segmented
                  label={t('settings.askLevel')}
                  value={s.askLevel}
                  onChange={(v) => updateSettings({ askLevel: v })}
                  options={(['less', 'balanced', 'more'] as const).map((v) => ({ value: v, label: t(`settings.level.${v}`) }))}
                />
                <span className="text-[13px] text-ink-muted">{t(`settings.levelSub.${s.askLevel}`)}</span>
              </div>
            </Card>
          </section>
          <section className="flex flex-col gap-2">
            <SectionTitle>{t('settings.voice')}</SectionTitle>
            <Card className="flex flex-col divide-y divide-line py-1">
              <LinkRow to="/language" icon={Languages} label={t('settings.appLanguage')} value={lang} />
              <LinkRow to="/ask" icon={Volume2} label={t('settings.voiceName')} value={t('settings.voiceValue')} />
              <Toggle label={t('settings.bigText')} checked={s.bigText} onChange={set('bigText')} />
            </Card>
          </section>
        </div>
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-2">
            <SectionTitle>{t('settings.payments')}</SectionTitle>
            <Card className="flex flex-col divide-y divide-line py-1">
              <LinkRow to="/settings/limits" icon={Gauge} label={t('limits.title')} value={t('settings.limitsSub')} />
              <Toggle label={t('settings.cooling')} description={t('settings.coolingSub')} checked={s.coolingTime} onChange={set('coolingTime')} />
            </Card>
          </section>
          <section className="flex flex-col gap-2">
            <SectionTitle>{t('settings.security')}</SectionTitle>
            <Card className="flex flex-col divide-y divide-line py-1">
              <FingerprintToggle />
              <LinkRow to="/setup/pin" icon={KeyRound} label={t('settings.changePin')} />
              <LinkRow to="/settings/privacy" icon={ShieldCheck} label={t('privacy.title')} />
              <LinkRow to="/settings" icon={MonitorSmartphone} label={t('settings.devices')} value={t('settings.devicesValue')} />
            </Card>
          </section>
          <section className="flex flex-col gap-2">
            <SectionTitle>{t('settings.help')}</SectionTitle>
            <Card className="flex flex-col divide-y divide-line py-1">
              <LinkRow to="/ask" icon={CircleHelp} label={t('settings.helpQ')} />
              <LinkRow to="/system" icon={Fingerprint} label={t('settings.about')} value={t('settings.version')} />
            </Card>
          </section>
        </div>
      </div>
    </div>
  )
}
