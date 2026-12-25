import { BellRing, BrainCircuit, CircleCheck, Flag, Globe, ShieldAlert, ShieldCheck, Sparkles, Trash2, Volume2, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ButtonLink, Card, PageHeader, StatusHero } from '../../components/ui'
import { scanExplain } from '../../lib/agents'
import { cn } from '../../lib/cn'
import { analyze, highlight, type ScanResult } from './analyze'
import { readScan, SAMPLE_MESSAGE, speak } from './scanStore'

const TONE = { scam: 'danger', suspicious: 'caution', safe: 'safe' } as const

export function ScanResultPage() {
  const { t, i18n } = useTranslation()
  const [result] = useState<ScanResult>(() => readScan() ?? analyze('message', SAMPLE_MESSAGE))
  const [ai, setAi] = useState<{ explanation: string; steps: string[] } | null>(null)
  const [aiLoading, setAiLoading] = useState(true)

  // The AI agent adds a plain-language explanation; the verdict above is the app's own and shows at once.
  useEffect(() => {
    let live = true
    void scanExplain({ kind: result.kind, text: result.input, local_verdict: result.verdict, language: i18n.resolvedLanguage ?? 'en' }).then((r) => {
      if (!live) return
      if (r?.by === 'ai' && r.explanation) setAi({ explanation: r.explanation, steps: r.what_to_do })
      setAiLoading(false)
    })
    return () => {
      live = false
    }
  }, [result, i18n.resolvedLanguage])
  const { verdict } = result
  const title = t(`result.title.${verdict}`)
  const summary = result.pattern ? t(`result.pattern.${result.pattern}`) : t(`result.summary.${verdict}`)
  const parts = highlight(result.input, result.tricks)
  const warnFamily = async () => {
    const text = t('result.familyText', { summary })
    if (navigator.share) await navigator.share({ title: t('nav.scamScanner'), text }).catch(() => {})
    else await navigator.clipboard?.writeText(text).catch(() => {})
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('result.pageTitle')} backTo="/scanner" crumbs={[{ label: t('nav.scamScanner'), to: '/scanner' }]} />
      <StatusHero tone={TONE[verdict]} className="flex flex-col gap-2">
        <span className="flex items-center gap-2.5">
          {verdict === 'safe' ? <ShieldCheck size={30} aria-hidden /> : <ShieldAlert size={30} aria-hidden />}
          <h1 className="m-0 text-[26px] font-extrabold">{title}</h1>
        </span>
        <p className="m-0 text-[15px] opacity-95">
          {summary} · {t('result.sure', { percent: result.confidence })}
        </p>
        <button
          type="button"
          onClick={() => speak(`${title}. ${summary}`)}
          className="mt-1 inline-flex cursor-pointer items-center gap-2 self-start rounded-full border-0 bg-white/18 px-3.5 py-2 text-sm font-bold text-white hover:bg-white/26"
        >
          <Volume2 size={16} aria-hidden />
          {t('result.listen')}
        </button>
      </StatusHero>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <div className="flex flex-col gap-6">
          {result.tricks.length ? (
            <Card className="flex flex-col gap-4">
              <h2 className="m-0 text-base font-extrabold">{t('result.tricksTitle')}</h2>
              <p className="m-0 rounded-2xl bg-surface-soft p-4 text-[15px] leading-7">
                {parts.map((p, i) =>
                  p.mark ? (
                    <mark key={i} className="rounded bg-danger-100 px-0.5 font-bold [box-decoration-break:clone] text-danger-700">
                      {p.text}
                    </mark>
                  ) : (
                    <span key={i}>{p.text}</span>
                  ),
                )}
              </p>
              <ol className="m-0 flex list-none flex-col gap-3 p-0">
                {result.tricks.map((tr, i) => (
                  <li key={tr.key} className="flex items-start gap-3 text-[15px]">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-danger-100 text-sm font-extrabold text-danger-700">{i + 1}</span>
                    <span className="pt-0.5">
                      <strong>{t(`result.trick.${tr.key}`)}</strong> {t(`result.trickWhy.${tr.key}`)}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          ) : (
            <Card className="flex items-start gap-3">
              <CircleCheck size={22} aria-hidden className="mt-0.5 shrink-0 text-safe-600" />
              <p className="m-0 text-[15px]">{t('result.noTricks')}</p>
            </Card>
          )}
          {result.model ? (
            <Card className="flex flex-col gap-3">
              <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
                <BrainCircuit size={18} aria-hidden className="text-blue-600" />
                {t('result.modelTitle')}
              </h2>
              <p className="m-0 text-[15px]">{t('result.modelBody', { percent: result.model.percent })}</p>
              <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-surface-soft">
                <span className={cn('grow-x block h-full rounded-full', result.model.percent >= 70 ? 'bg-danger-600' : result.model.percent >= 40 ? 'bg-caution-600' : 'bg-safe-600')} style={{ width: `${Math.max(3, result.model.percent)}%` }} />
              </span>
              {result.model.words.length ? <p className="m-0 text-sm text-ink-muted">{t('result.modelWords', { list: result.model.words.join(', ') })}</p> : null}
            </Card>
          ) : null}
          {ai || aiLoading ? (
            <Card className="flex flex-col gap-2" aria-live="polite">
              <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
                <Sparkles size={18} aria-hidden className="text-blue-600" />
                {t('result.aiTitle')}
              </h2>
              {ai ? (
                <>
                  <p className="m-0 text-[15px] leading-6">{ai.explanation}</p>
                  {ai.steps.length ? (
                    <ul className="m-0 flex flex-col gap-1 pl-5 text-[15px]">
                      {ai.steps.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  ) : null}
                </>
              ) : (
                <p className="m-0 text-sm text-ink-muted">{t('result.aiLoading')}</p>
              )}
            </Card>
          ) : null}
          {verdict !== 'safe' ? (
            <Card className="flex flex-col gap-3">
              <h2 className="m-0 text-base font-extrabold">{t('result.todo')}</h2>
              {[
                { key: 'noLink', icon: XCircle },
                { key: 'noOtp', icon: XCircle },
                { key: 'delete', icon: Trash2 },
              ].map(({ key, icon: Icon }) => (
                <span key={key} className="flex items-center gap-2.5 text-[15px]">
                  <Icon size={18} aria-hidden className="text-danger-600" />
                  {t(`result.do.${key}`)}
                </span>
              ))}
            </Card>
          ) : null}
        </div>
        <aside className="flex flex-col gap-6">
          {result.site ? (
            <Card className="flex flex-col gap-3">
              <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
                <Globe size={18} aria-hidden className="text-blue-600" />
                {t('result.linkCheck')}
              </h2>
              <dl className="m-0 flex flex-col text-sm">
                {[
                  ['website', result.site.domain],
                  ['official', t(result.site.official ? 'common.yes' : 'common.no')],
                  ...(result.site.ageDays !== undefined ? [['created', t('result.daysAgo', { count: result.site.ageDays })]] : []),
                  ['listed', t(result.site.listed ? 'common.yes' : 'common.no')],
                  ...(result.site.looksLike ? [['looksLike', result.site.looksLike]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-line py-2.5 last:border-0">
                    <dt className="text-ink-muted">{t(`result.site.${k}`)}</dt>
                    <dd className="m-0 text-right font-semibold break-all">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          ) : null}
          {verdict !== 'safe' ? (
            <div className="flex flex-col gap-3">
              <ButtonLink to={`/report-scam?${result.kind === 'upi' ? 'upi' : result.site ? 'link' : 'phone'}=${encodeURIComponent(result.site?.domain ?? result.input.slice(0, 80))}`} variant="danger" size="lg" block icon={<Flag size={18} aria-hidden />}>
                {t('result.report')}
              </ButtonLink>
              <Button variant="secondary" size="lg" block icon={<BellRing size={18} aria-hidden />} onClick={() => void warnFamily()}>
                {t('result.warnFamily')}
              </Button>
            </div>
          ) : (
            <ButtonLink to="/scanner" variant="secondary" size="lg" block>
              {t('result.checkAnother')}
            </ButtonLink>
          )}
        </aside>
      </div>
    </div>
  )
}
