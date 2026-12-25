import { CircleCheck, CircleHelp, CircleX, ExternalLink, FileSearch } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { Brand } from '../../components/shell/Brand'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'
import { Button, Card } from '../../components/ui'
import { verifySeal } from '../../lib/agents'
import { cn } from '../../lib/cn'
import { localeFor } from '../../lib/format'
import { fingerprint, shortHash } from '../recovery/seal'
import { readCheckLink } from './certificate'

type Answer = { result: 'genuine' | 'changed' | 'not_found' | 'offline'; network?: string | null; sealed_at?: string | null; explorer_url?: string | null }

/**
 * Anyone (police, a bank, a family member) can check a file here without an account. The file never leaves
 * their device: only its fingerprint is compared with the seal on the blockchain.
 */
export function VerifyPage() {
  const { t, i18n } = useTranslation()
  const { hash } = useLocation()
  const [cert] = useState(() => readCheckLink(hash))
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState<string | null>(null)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const pick = useRef<HTMLInputElement>(null)

  const onFile = async (file: File | undefined) => {
    if (!file || !cert) return
    setBusy(true)
    setAnswer(null)
    setName(file.name)
    const mine = await fingerprint(await file.arrayBuffer())
    if (mine !== cert.hash) setAnswer({ result: 'changed' })
    else setAnswer((await verifySeal(cert)) ?? { result: 'offline' })
    setBusy(false)
  }

  const Icon = !answer ? FileSearch : answer.result === 'genuine' ? CircleCheck : answer.result === 'changed' ? CircleX : CircleHelp
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-6">
      <div className="flex items-center justify-between gap-3">
        <Brand />
        <LanguageSwitcher />
      </div>
      <header className="flex flex-col gap-2 pt-6">
        <h1 className="m-0 text-[30px] leading-9 font-extrabold">{t('verify.title')}</h1>
        <p className="m-0 text-base leading-6 text-ink-muted">{t('verify.body')}</p>
      </header>
      {cert ? (
        <Card padding="lg" className="flex flex-col gap-5">
          <dl className="m-0 flex justify-between gap-3 text-sm">
            <dt className="text-ink-muted">{t('verify.expected')}</dt>
            <dd className="m-0 font-semibold">
              <code>{shortHash(cert.hash)}</code>
            </dd>
          </dl>
          <input ref={pick} type="file" hidden data-testid="verify-file" onChange={(e) => void onFile(e.target.files?.[0])} />
          <Button size="lg" block disabled={busy} icon={<FileSearch size={20} aria-hidden />} onClick={() => pick.current?.click()}>
            {t(busy ? 'verify.checking' : 'verify.choose')}
          </Button>
          {answer ? (
            <div role="status" className="flex items-start gap-3">
              <Icon size={28} aria-hidden className={cn('shrink-0', answer.result === 'genuine' ? 'text-safe-600' : answer.result === 'changed' ? 'text-danger-600' : 'text-caution-600')} />
              <span className="flex flex-col gap-1">
                <strong className="text-lg">{t(`verify.result.${answer.result}`)}</strong>
                <span className="text-sm leading-[21px] text-ink-muted">{t(`verify.why.${answer.result}`, { name })}</span>
                {answer.sealed_at ? (
                  <span className="text-sm">
                    {t('verify.sealedOn', {
                      date: new Date(answer.sealed_at).toLocaleString(localeFor(i18n.resolvedLanguage ?? 'en'), { dateStyle: 'medium', timeStyle: 'short' }),
                      where: t(answer.network === 'polygon-amoy' ? 'verify.polygon' : 'verify.practice'),
                    })}
                  </span>
                ) : null}
                {answer.explorer_url ? (
                  <a href={answer.explorer_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600">
                    {t('evidence.viewChain')}
                    <ExternalLink size={14} aria-hidden />
                  </a>
                ) : null}
              </span>
            </div>
          ) : null}
        </Card>
      ) : (
        <Card padding="lg">
          <p className="m-0 text-base leading-6">{t('verify.noLink')}</p>
        </Card>
      )}
    </main>
  )
}
