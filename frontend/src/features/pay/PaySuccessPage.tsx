import { CircleCheck, Download, Share2, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router'
import { Button, ButtonLink, Card, StatusHero } from '../../components/ui'
import { localeFor, rupees } from '../../lib/format'
import { bankOf, useAccount } from '../account/useAccount'
import { readPayment } from './draft'
import { drawReceipt, type ReceiptText } from './receipt'

const SITE = 'hunters-shield.web.app'

/** The receipt: what a bank receipt shows, the safety check that was made, and a picture of it to share. */
export function PaySuccessPage() {
  const { t, i18n } = useTranslation()
  const [draft] = useState(readPayment)
  const me = useAccount()
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const account = me.accounts.find((a) => a.id === draft?.account) ?? me.accounts[0]
  const lang = i18n.resolvedLanguage ?? 'en'
  const from = draft?.app ? `${draft.app.name} · ${draft.app.upi}` : account ? `${bankOf(account.bankCode).name} - ${account.last4}` : ''
  const name = me.name

  const receipt = useMemo<ReceiptText | null>(() => {
    if (!draft?.reference || !draft.at) return null
    const when = new Date(draft.at).toLocaleString(localeFor(lang), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
    return {
      brand: t('app.name'),
      title: t('done.title'),
      amount: rupees(draft.amount),
      practice: t('done.practice'),
      to: { label: t('done.row.to'), name: draft.name, small: draft.name === draft.upi ? undefined : draft.upi },
      from: { label: t('done.row.from'), name, small: from },
      when: { label: t('done.row.when'), value: when },
      reference: { label: t('done.row.reference'), value: draft.reference },
      note: draft.note ? { label: t('done.row.note'), value: draft.note } : undefined,
      checked: t('done.checkedShort'),
      footer: SITE,
    }
  }, [draft, lang, t, name, from])

  useEffect(() => {
    if (!receipt) return
    let url: string | null = null
    let live = true
    void drawReceipt(receipt)
      .catch(() => null)
      .then((blob) => {
        if (!blob || !live) return
        url = URL.createObjectURL(blob)
        setPicture({ blob, url })
      })
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [receipt])

  if (!draft?.reference || !receipt) return <Navigate to="/" replace />

  const rows = [
    { label: receipt.to.label, value: receipt.to.name, small: receipt.to.small },
    { label: receipt.when.label, value: receipt.when.value },
    { label: receipt.from.label, value: receipt.from.name, small: receipt.from.small },
    { label: receipt.reference.label, value: receipt.reference.value },
    ...(receipt.note ? [{ label: receipt.note.label, value: receipt.note.value }] : []),
  ]
  const fileName = `hunters-shield-${draft.reference}.png`
  const save = () => {
    if (!picture) return
    const a = document.createElement('a')
    a.href = picture.url
    a.download = fileName
    a.click()
  }
  const share = async () => {
    const text = t('done.shareText', { from: name, amount: rupees(draft.amount), name: draft.name, link: `https://${SITE}` })
    const files = picture ? [new File([picture.blob], fileName, { type: 'image/png' })] : []
    if (files.length && navigator.canShare?.({ files })) return void navigator.share({ files, text }).catch(() => {})
    if (navigator.share) return void navigator.share({ text }).catch(() => {})
    // A laptop with no share menu: save the picture and copy the message, ready to paste.
    save()
    await navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(true)
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <StatusHero tone="safe" className="flex flex-col items-center gap-2 py-9 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-white/20 ring-8 ring-white/10">
          <CircleCheck size={36} aria-hidden />
        </span>
        <h1 className="m-0 text-xl font-extrabold">{t('done.title')}</h1>
        <span className="font-money text-[48px] leading-none font-semibold">{rupees(draft.amount)}</span>
        <span className="text-sm opacity-95">{t('done.sentTo', { name: draft.name })}</span>
      </StatusHero>
      <p className="m-0 rounded-2xl bg-caution-100 px-4 py-3 text-center text-sm font-bold text-caution-700">{t('done.practice')}</p>
      <Card className="flex flex-col">
        <dl className="m-0 flex flex-col">
          {rows.map((row: { label: string; value: string; small?: string }) => (
            <div key={row.label} className="flex justify-between gap-4 border-b border-line py-3 text-sm last:border-0">
              <dt className="shrink-0 text-ink-muted">{row.label}</dt>
              <dd className="m-0 flex flex-col text-right font-semibold break-words">
                {row.value}
                {row.small ? <span className="text-[13px] font-normal break-all text-ink-muted">{row.small}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-2 flex items-center gap-2 rounded-xl bg-safe-100 px-3 py-2.5 text-[13px] font-bold text-safe-700">
          <ShieldCheck size={16} aria-hidden className="shrink-0" />
          {t('done.checked', { score: draft.result?.score ?? 0 })}
        </p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" icon={<Share2 size={18} aria-hidden />} onClick={() => void share()}>
          {t('done.share')}
        </Button>
        <ButtonLink to="/" size="lg">
          {t('done.done')}
        </ButtonLink>
      </div>
      {copied ? (
        <p role="status" className="m-0 text-center text-sm font-semibold text-safe-700">
          {t('done.copied')}
        </p>
      ) : null}
      {picture ? (
        <figure className="m-0 flex flex-col gap-3">
          <figcaption className="flex items-center justify-between text-sm font-bold">
            {t('done.picture')}
            <button type="button" onClick={save} className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-2 text-sm font-bold text-blue-600">
              <Download size={16} aria-hidden />
              {t('done.save')}
            </button>
          </figcaption>
          <img src={picture.url} alt={t('done.pictureAlt', { amount: rupees(draft.amount), name: draft.name })} className="w-full rounded-3xl shadow-[var(--shadow-card)]" />
        </figure>
      ) : null}
    </div>
  )
}
