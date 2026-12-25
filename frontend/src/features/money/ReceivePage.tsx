import { BadgeCheck, Check, Copy, Download, ShieldAlert, Share2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Button, Card, PageHeader, QrCode, TextField } from '../../components/ui'
import { rupees } from '../../lib/format'
import { initials } from '../../lib/initials'
import { useAccount } from '../account/useAccount'
import { PaymentAmount } from './PaymentRow'
import { upiPayLink } from './qr'

export function ReceivePage() {
  const { t } = useTranslation()
  const account = useAccount()
  const name = account.name
  const upiId = account.upiId
  const [copied, setCopied] = useState(false)
  const [amountText, setAmountText] = useState('')
  const [amount, setAmount] = useState<number | undefined>()
  const link = upiPayLink(upiId, name, amount)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(upiId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the ID is on screen to copy by hand */
    }
  }
  const share = async () => {
    const text = t('receive.shareText', { name, upi: upiId })
    if (navigator.share) await navigator.share({ title: t('receive.title'), text }).catch(() => {})
    else await copy()
  }
  const download = () => {
    const svg = document.querySelector('#hs-receive-qr svg')
    if (!svg) return
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'my-upi-qr.svg' })
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const setFixedAmount = (e: FormEvent) => {
    e.preventDefault()
    const value = Number(amountText.replace(/[,\s₹]/g, ''))
    setAmount(Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : undefined)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('receive.title')} subtitle={t('receive.subtitle')} backTo="/" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <Card padding="lg" className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-[linear-gradient(145deg,#0a1a3f_0%,#1b2c78_100%)] text-lg font-bold text-white">
            {initials(name)}
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-lg font-extrabold">{name}</span>
            <span className="text-sm text-ink-muted">{upiId}</span>
          </div>
          <div id="hs-receive-qr" className="rounded-3xl border border-line bg-white p-4 shadow-[var(--shadow-card)]">
            <QrCode value={link} size={220} label={t('receive.qrLabel', { upi: upiId })} />
          </div>
          {amount ? <span className="rounded-full bg-blue-100 px-3.5 py-1.5 text-sm font-bold text-blue-600">{t('receive.asking', { amount: rupees(amount) })}</span> : null}
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-safe-700">
            <BadgeCheck size={16} aria-hidden />
            {t('receive.signed')}
          </span>
          <div className="grid w-full max-w-sm grid-cols-3 gap-2 [&>button]:min-h-15 [&>button]:flex-col [&>button]:gap-1 [&>button]:px-1 [&>button]:text-[13px] sm:[&>button]:min-h-11 sm:[&>button]:flex-row sm:[&>button]:gap-2 sm:[&>button]:text-sm">
            <Button variant="secondary" onClick={() => void copy()} icon={copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}>
              {copied ? t('receive.copied') : t('receive.copy')}
            </Button>
            <Button variant="secondary" onClick={download} icon={<Download size={18} aria-hidden />}>
              {t('receive.download')}
            </Button>
            <Button variant="secondary" onClick={() => void share()} icon={<Share2 size={18} aria-hidden />}>
              {t('receive.share')}
            </Button>
          </div>
        </Card>
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('receive.setAmount')}</h2>
            <form onSubmit={setFixedAmount} className="flex items-end gap-3">
              <TextField
                className="min-w-0 flex-1"
                label={t('receive.amountLabel')}
                leading="₹"
                inputMode="decimal"
                placeholder="500"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
              />
              <Button type="submit" className="h-13">
                {t('receive.makeQr')}
              </Button>
            </form>
          </Card>
          <div role="note" className="flex gap-3 rounded-2xl border border-[rgb(220_38_38/0.25)] bg-danger-100 p-4 text-sm leading-[21px] text-[#7f1d1d]">
            <ShieldAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-danger-600" />
            <p className="m-0">
              <strong>{t('receive.neverTitle')}</strong> {t('receive.neverBody')}
            </p>
          </div>
          <Card className="flex flex-col gap-2">
            <h2 className="m-0 mb-1 text-base font-extrabold">{t('receive.recent')}</h2>
            <ul className="m-0 list-none p-0">
              {account.payments.filter((p) => p.status === 'received').map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <Avatar name={p.name} size="sm" className="size-10" />
                  <span className="flex-1 font-bold">{p.name}</span>
                  <PaymentAmount payment={p} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
