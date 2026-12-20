import { Hammer, Palette } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMatches, useNavigate } from 'react-router'
import { signOut } from '../session/session'
import type { Screen } from '../../app/screens'
import { Badge, Button, ButtonLink, Card } from '../../components/ui'

const DESIGNS_URL = 'https://claude.ai/artifact/LU392oQLyd3gDMpW2cT1dY'

/**
 * Stand-in for a screen that is not built yet. It names the design it will follow
 * and the build step that replaces it, so the whole app can be clicked through today.
 */
export function PlaceholderPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const screen = (useMatches().at(-1)?.handle as { screen?: Screen } | undefined)?.screen
  if (!screen) return null

  const designs = [
    screen.phone ? t('placeholder.phoneDesign', { n: screen.phone }) : null,
    screen.laptop ? t('placeholder.laptopDesign', { n: screen.laptop }) : null,
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Badge tone="info" className="self-start">
          {t('placeholder.comingInStep', { step: screen.step })}
        </Badge>
        <h1 className="m-0 text-[28px] font-extrabold">{screen.title}</h1>
      </header>
      <Card padding="lg" className="flex flex-col gap-4">
        <p className="m-0 flex items-start gap-3 text-ink-muted">
          <Hammer size={20} aria-hidden className="mt-0.5 shrink-0 text-saffron-500" />
          {t('placeholder.body')}
        </p>
        {designs.length > 0 ? (
          <p className="m-0 flex items-start gap-3 text-ink-muted">
            <Palette size={20} aria-hidden className="mt-0.5 shrink-0 text-purple-600" />
            {t('placeholder.design', { list: designs.join(' · ') })}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <ButtonLink to={DESIGNS_URL} target="_blank" rel="noreferrer" variant="secondary">
            {t('placeholder.openDesigns')}
          </ButtonLink>
          {screen.id === 'profile' ? (
            <Button
              variant="danger"
              onClick={() => {
                signOut()
                void navigate('/start', { replace: true })
              }}
            >
              {t('shell.logOut')}
            </Button>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
