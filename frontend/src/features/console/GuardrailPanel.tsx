import { ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card } from '../../components/ui'
import { guardrailCounts } from '../../lib/agents'

const LAYERS = [
  { key: 'input', checks: ['personal_details', 'prompt_injection', 'harmful_request'] },
  { key: 'output', checks: ['unknown_link', 'unknown_phone', 'asks_for_secret', 'false_promise', 'made_up_figure', 'cites_source'] },
  { key: 'action', checks: ['agent_action'] },
] as const

/** The AI's safety checks, and how often each one stepped in since the server started. */
export function GuardrailPanel() {
  const { t } = useTranslation()
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  useEffect(() => {
    let live = true
    void guardrailCounts().then((c) => live && setCounts(c))
    return () => {
      live = false
    }
  }, [])
  const acted = (check: string) => ['masked', 'blocked', 'replaced'].reduce((s, a) => s + (counts?.[`${check}:${a}`] ?? 0), 0)
  const all = (check: string) => acted(check) + (counts?.[`${check}:passed`] ?? 0)
  return (
    <Card id="guardrails" padding="lg" className="flex scroll-mt-6 flex-col gap-4 xl:col-span-2">
      <h2 className="m-0 flex items-center gap-2 text-base font-extrabold">
        <ShieldCheck size={20} aria-hidden className="text-blue-600" />
        {t('guardrails.title')}
      </h2>
      <p className="m-0 text-sm text-ink-muted">{t(counts ? 'guardrails.body' : 'guardrails.off')}</p>
      <div className="grid gap-6 md:grid-cols-3">
        {LAYERS.map((l) => (
          <section key={l.key} className="flex flex-col gap-2">
            <h3 className="m-0 text-sm font-extrabold">{t(`guardrails.layer.${l.key}`)}</h3>
            <ul className="m-0 flex list-none flex-col p-0 text-sm">
              {l.checks.map((c) => (
                <li key={c} className="flex justify-between gap-3 border-b border-line py-2 last:border-0">
                  <span>{t(`guardrails.check.${c}`)}</span>
                  {counts ? <span className="shrink-0 font-bold tabular-nums">{t('guardrails.count', { acted: acted(c), all: all(c) })}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Card>
  )
}
