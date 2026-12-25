import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BackLink, Button, ChipGroup, StepProgress, Toggle } from '../../components/ui'
import { saveProfile } from '../account/ledger'
import { useSession } from '../session/session'
import { updateSettings } from '../settings/settings'

/** What "usual" means for each answer, used by the Shield Score until it learns from real payments. */
const USUAL = { small: 2000, medium: 8000, large: 25000 } as const

const WHO = ['salaried', 'business', 'student', 'retired', 'homemaker'] as const
const SIZE = ['small', 'medium', 'large'] as const
const NIGHT = ['yes', 'sometimes', 'rarely'] as const

/**
 * A few questions so the Shield Score knows what "normal" looks like for this person,
 * and honest payments are not stopped by mistake. Every question can be skipped.
 */
export function AboutYouPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  // Opened from Profile to change the answers, not during setup.
  const edit = useSession().setupDone
  const next = edit ? '/profile' : '/setup/link-bank'
  const [who, setWho] = useState<(typeof WHO)[number] | null>(null)
  const [size, setSize] = useState<(typeof SIZE)[number] | null>(null)
  const [night, setNight] = useState<(typeof NIGHT)[number] | null>(null)
  const [family, setFamily] = useState(true)

  const options = <T extends string>(group: string, values: readonly T[]) =>
    values.map((value) => ({ value, label: t(['aboutYou', group, value].join('.')) }))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4 pr-[124px] lg:pr-0">
        <BackLink to={edit ? '/profile' : '/setup/pin'} />
        <StepProgress step={4} total={5} />
        <Link to={next} className="py-2.5 text-sm font-semibold text-blue-600 no-underline">
          {t('common.skip')}
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="m-0 text-[26px] leading-8 font-extrabold">{t('aboutYou.title')}</h1>
        <p className="m-0 text-sm leading-[21px] text-ink-muted">{t('aboutYou.body')}</p>
      </div>

      <ChipGroup label={t('aboutYou.who.label')} options={options('who', WHO)} value={who} onChange={setWho} />
      <ChipGroup label={t('aboutYou.size.label')} options={options('size', SIZE)} value={size} onChange={setSize} />
      <ChipGroup label={t('aboutYou.night.label')} options={options('night', NIGHT)} value={night} onChange={setNight} />

      <div className="rounded-2xl bg-surface-soft px-4">
        <Toggle label={t('aboutYou.family.label')} description={t('aboutYou.family.body')} checked={family} onChange={setFamily} />
      </div>

      <Button
        size="lg"
        block
        onClick={() => {
          if (size) void saveProfile({ usualAmount: USUAL[size] }).catch(() => {})
          if (night === 'yes') updateSettings({ nightShift: true })
          void navigate(next)
        }}
      >
        {t('common.continue')}
      </Button>
    </div>
  )
}
