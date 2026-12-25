import { z } from 'zod'

/** What a check link carries. No names and no files: only fingerprints and where they were sealed. */
export const certificate = z.object({
  hash: z.string().regex(/^0x[0-9a-f]{64}$/),
  sealed_with: z.array(z.string().regex(/^0x[0-9a-f]{64}$/)).min(1).max(50),
  transaction_hash: z.string().regex(/^0x[0-9a-f]{64}$/),
})
export type Certificate = z.infer<typeof certificate>

/** The link keeps everything after "#", which browsers never send to a server. */
export function checkLink(c: Certificate, origin = window.location.origin) {
  return `${origin}/verify-seal#${btoa(JSON.stringify([c.hash, c.transaction_hash, ...c.sealed_with])).replace(/=+$/, '')}`
}

export function readCheckLink(hash: string): Certificate | null {
  try {
    const [h, tx, ...all] = JSON.parse(atob(hash.replace(/^#/, ''))) as string[]
    return certificate.parse({ hash: h, transaction_hash: tx, sealed_with: all })
  } catch {
    return null
  }
}
