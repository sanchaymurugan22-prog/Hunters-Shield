/** The file's SHA-256 fingerprint, worked out on this device. From step 21 it is also saved on Polygon. */
export async function fingerprint(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data)
  return '0x' + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

export const shortHash = (hash: string) => `${hash.slice(0, 6)}…${hash.slice(-4)}`
