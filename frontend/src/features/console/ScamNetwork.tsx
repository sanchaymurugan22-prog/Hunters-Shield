import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Card } from '../../components/ui'
import { cn } from '../../lib/cn'
import { guessType, useScamLinks, useScamList } from '../account/community'
import { findGangs, layout, placeLabels, radius, SAMPLE_LINKS, SAMPLE_NODES, type NetNode } from './network'

const FILL: Record<NetNode['type'], string> = { upi: '#c81e4a', phone: '#f2600c', link: '#5d3fd0', app: '#2346e8', qr: '#2346e8' }
const W = 640
const H = 360

/** The scam network map: which reported IDs, numbers and links belong to one gang. */
export function ScamNetwork() {
  const { t } = useTranslation()
  const listed = useScamList(60)
  const links = useScamLinks()
  const live = useMemo(() => {
    const nodes = new Map<string, NetNode>((listed ?? []).map((l) => [l.shown, { id: l.shown, type: l.type, reports: l.count }]))
    // Something mentioned beside a scammer but not reported itself yet still belongs on the map.
    for (const id of (links ?? []).flatMap((l) => [l.a, l.b])) if (!nodes.has(id)) nodes.set(id, { id, type: guessType(id), reports: 0 })
    return findGangs([...nodes.values()], links ?? [])
  }, [listed, links])
  const gangs = useMemo(() => (live.length ? live : findGangs(SAMPLE_NODES, SAMPLE_LINKS)), [live])
  const [picked, setPicked] = useState(0)
  const gang = gangs[Math.min(picked, gangs.length - 1)]
  const dots = useMemo(() => layout(gang, W, H), [gang])
  const labels = useMemo(() => placeLabels(dots, gang.links, W, H), [dots, gang])
  const at = new Map(dots.map((d) => [d.id, d]))

  return (
    <Card id="network" padding="lg" className="flex scroll-mt-6 flex-col gap-4 xl:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-base font-extrabold">{t('network.title')}</h2>
        <Badge tone={live.length ? 'safe' : 'neutral'} dot>
          {t(live.length ? 'bank.live' : 'network.sample')}
        </Badge>
      </div>
      <p className="m-0 max-w-3xl text-sm text-ink-muted">{t('network.body')}</p>
      <div role="tablist" aria-label={t('network.gangs')} className="flex flex-wrap gap-2">
        {gangs.slice(0, 6).map((g, i) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={g === gang}
            onClick={() => setPicked(i)}
            className={cn('cursor-pointer rounded-xl px-4 py-2.5 text-sm font-bold', g === gang ? 'border-0 bg-navy-900 text-white' : 'border border-line bg-white text-ink hover:border-blue-500')}
          >
            {t('network.gang', { number: g.id, count: g.nodes.length })}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('network.label', { count: gang.nodes.length, centre: gang.centre.id })} className="h-auto w-full rounded-2xl bg-surface-soft">
          {gang.links.map((l) => (
            <line key={`${l.a}|${l.b}`} x1={at.get(l.a)!.x} y1={at.get(l.a)!.y} x2={at.get(l.b)!.x} y2={at.get(l.b)!.y} stroke="#9aa3c7" strokeWidth="2" />
          ))}
          {dots.map((d) => (
            <g key={d.id}>
              {d.id === gang.centre.id ? <circle cx={d.x} cy={d.y} r={radius(d) + 5} fill="none" stroke={FILL[d.type]} strokeWidth="3" /> : null}
              <circle cx={d.x} cy={d.y} r={radius(d)} fill={FILL[d.type]} stroke="#fff" strokeWidth="2" />
            </g>
          ))}
          {labels.map((l) => (
            <text key={l.id} x={l.x} y={l.y} textAnchor={l.anchor} fontSize="14" fontWeight="600" fill="#14143a" stroke="#f1f4fb" strokeWidth="4" paintOrder="stroke">
              {l.id}
            </text>
          ))}
        </svg>
        <dl className="m-0 flex flex-col text-sm">
          {[
            ['first', gang.centre.id],
            ['reports', gang.reports.toLocaleString('en-IN')],
            ['splits', t('network.pieces', { count: gang.splits })],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5 border-b border-line py-3 last:border-0">
              <dt className="text-ink-muted">{t(`network.${k}`)}</dt>
              <dd className="m-0 text-base font-extrabold break-all">{v}</dd>
            </div>
          ))}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-3 text-xs text-ink-muted">
            {(['upi', 'phone', 'link', 'app'] as const).map((k) => (
              <span key={k} className="flex items-center gap-1.5">
                <span aria-hidden className="size-3 rounded-full" style={{ background: FILL[k] }} />
                {t(`report2.target.${k}`)}
              </span>
            ))}
          </div>
        </dl>
      </div>
    </Card>
  )
}
