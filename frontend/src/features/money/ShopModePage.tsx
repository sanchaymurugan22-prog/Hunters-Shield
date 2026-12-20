import { CircleCheck, Store, TriangleAlert, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Card, HeroCard, PageHeader, Toggle } from '../../components/ui'
import { rupees } from '../../lib/format'
import { SHOP_PAYMENTS } from '../../lib/sample'

/** Speaks a line aloud with the browser's own voice (Bhashini voices arrive in step 18). */
function speak(text: string, lang: string) {
  if (!('speechSynthesis' in window)) return false
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
  return true
}

/**
 * For shop owners: every payment that really reaches the bank is spoken aloud,
 * so a customer's fake "payment done" screen can't fool the shopkeeper.
 */
export function ShopModePage() {
  const { t } = useTranslation()
  const [on, setOn] = useState(true)
  const [bilingual, setBilingual] = useState(true)
  const [refunds, setRefunds] = useState(true)
  const latest = SHOP_PAYMENTS[0]
  const total = 18640

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('shop.title')}
        subtitle={t('shop.subtitle')}
        backTo="/profile"
        actions={<Badge tone={on ? 'safe' : 'neutral'} dot>{on ? t('shop.on') : t('shop.off')}</Badge>}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <div className="flex flex-col gap-6">
          <HeroCard className="flex flex-col gap-3">
            <span className="text-xs font-extrabold tracking-[0.8px] text-[#7ee2b0]">{t('shop.justNow')}</span>
            <div className="flex items-center gap-3">
              <span className="bg-safe flex size-12 items-center justify-center rounded-2xl">
                <CircleCheck size={26} aria-hidden />
              </span>
              <div className="flex flex-col">
                <span className="font-money text-[30px] font-semibold">{t('shop.received', { amount: rupees(latest.amount) })}</span>
                <span className="text-sm text-[#c7d2fe]">{t('shop.from', { name: latest.name, time: latest.time })}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-white/8 px-4 py-3">
              <span lang="ta" className="flex-1 text-[15px]">
                🔊 “இருநூற்று நாற்பது ரூபாய் வந்தது”
              </span>
              <Button
                variant="secondary"
                icon={<Volume2 size={18} aria-hidden />}
                onClick={() => speak(t('shop.voiceLine', { amount: latest.amount }), 'en-IN')}
              >
                {t('shop.play')}
              </Button>
            </div>
            <p className="m-0 text-[13px] text-[#a9b3d6]">{t('shop.onlyReal')}</p>
          </HeroCard>

          <div className="grid grid-cols-2 gap-4">
            <Card className="flex flex-col gap-1">
              <span className="text-sm text-ink-muted">{t('shop.today')}</span>
              <span className="font-display text-2xl font-extrabold">{rupees(total)}</span>
              <span className="text-[13px] text-ink-muted">{t('shop.paymentsCount', { count: 64 })}</span>
            </Card>
            <Card className="flex flex-col gap-1">
              <span className="text-sm text-ink-muted">{t('shop.fakesCaught')}</span>
              <span className="font-display text-2xl font-extrabold text-danger-600">2</span>
              <span className="text-[13px] text-ink-muted">{t('shop.thisWeek')}</span>
            </Card>
          </div>

          <div role="note" className="flex gap-3 rounded-2xl border border-[rgb(220_38_38/0.25)] bg-danger-100 p-4">
            <TriangleAlert size={22} aria-hidden className="mt-0.5 shrink-0 text-danger-600" />
            <div className="flex flex-col gap-1 text-sm leading-[21px]">
              <strong className="text-danger-700">{t('shop.fakeTitle', { time: '2:48 pm' })}</strong>
              <span className="text-[#7f1d1d]">{t('shop.fakeBody', { amount: rupees(1200) })}</span>
            </div>
          </div>

          <Card className="flex flex-col gap-1">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('shop.todaysPayments')}</h2>
            <ul className="m-0 list-none p-0">
              {SHOP_PAYMENTS.map((p) => (
                <li key={`${p.name}-${p.time}`} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                  <span className="flex size-10 items-center justify-center rounded-full bg-safe-100 text-safe-600">
                    <Store size={18} aria-hidden />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="font-bold">{p.name}</span>
                    <span className="text-[13px] text-ink-muted">{p.time}</span>
                  </span>
                  <span className="font-extrabold text-safe-600">+{rupees(p.amount)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('shop.settings')}</h2>
            <Toggle label={t('shop.mode')} description={t('shop.modeBody')} checked={on} onChange={setOn} />
            <Toggle label={t('shop.bilingual')} checked={bilingual} onChange={setBilingual} />
            <Toggle label={t('shop.refunds')} checked={refunds} onChange={setRefunds} />
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 text-base font-extrabold">{t('shop.stickerTitle')}</h2>
            <p className="m-0 flex items-center gap-2 text-sm text-safe-700">
              <CircleCheck size={18} aria-hidden />
              {t('shop.stickerOk', { time: '9:02 am' })}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
