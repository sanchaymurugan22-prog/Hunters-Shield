import type { TFunction } from 'i18next'
import { rupees } from '../../lib/format'
import { isAndroidApp } from '../../lib/native'
import type { ShieldResult } from '../pay/score'

/** One reason in plain words: what we saw, and what it means for the person. */
export interface WhyLine {
  key: string
  text: string
  note?: string
}

/** A website can't see calls or screen sharing, so it must not say there is none. The Android app can. */
const HIDDEN_ON_WEB = new Set(['noCall', 'noScreenShare'])

/** Turns the score into sentences about this payment, with the person's own numbers in them. */
export function whyLines(t: TFunction, result: ShieldResult): { careful: WhyLine[]; good: WhyLine[] } {
  const f = result.facts ?? { amount: 0, timesPaid: 0, reports: 0 }
  const amount = rupees(f.amount)
  // Only when we really know what they usually pay, from their payments or from what they told us.
  const usual = f.usual ? t('why.note.usual', { usual: rupees(Math.round(f.usual)) }) : undefined

  // A round amount means nothing by itself, so it is not worth a worry on a payment that looks safe.
  const worth = result.reasons.filter((r) => result.level !== 'green' || r.key !== 'roundAmount')
  const careful = worth.map(({ key }): WhyLine => {
    let text = t(`shieldReason.${key}`)
    let note: string | undefined = t(`why.note.${key}`, { defaultValue: '' })
    if (key === 'firstTimeReceiver' && f.timesPaid > 1) text = t('why.paidTwice', { n: f.timesPaid })
    if (key === 'reportedUpi' && f.reports > 1) text = t('why.manyReports', { n: f.reports })
    if (key === 'newUpiId' && f.ageDays && f.ageDays > 1 && f.ageDays < 30) text = t('why.daysOld', { n: f.ageDays })
    if (key === 'unusualAmount' && f.usual) text = t('why.timesUsual', { amount, n: Math.round(f.amount / f.usual) })
    if (key === 'amountAboveUsual' && f.usual) text = t('why.overUsual', { amount })
    if (key === 'unusualAmount' || key === 'amountAboveUsual') note = usual
    return { key, text, note: note || undefined }
  })

  const good = result.good
    .filter((key) => isAndroidApp() || !HIDDEN_ON_WEB.has(key))
    .filter((key) => key !== 'normalAmount' || f.usual)
    .map((key): WhyLine => {
      if (key === 'paidBefore' && result.facts) return { key, text: f.timesPaid > 1 ? t('why.paidBefore', { n: f.timesPaid }) : t('why.marked') }
      if (key === 'normalAmount') return { key, text: t('why.normal', { amount }), note: usual }
      if (key === 'noReports') return { key, text: t('why.noReports') }
      return { key, text: t(`shieldGood.${key}`) }
    })
  return { careful, good }
}
