import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../components/ui'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="m-0 text-3xl font-extrabold">{t('notFound.title')}</h1>
      <p className="m-0 text-ink-muted">{t('notFound.body')}</p>
      <ButtonLink to="/">{t('notFound.goHome')}</ButtonLink>
    </main>
  )
}
