const KEY = 'hs.join'

/** An invite opened before signing in is kept for this tab, then picked up after sign-in. */
export function pendingInvite(): string | null {
  try {
    const code = sessionStorage.getItem(KEY)
    if (code) sessionStorage.removeItem(KEY)
    return code
  } catch {
    return null
  }
}

export function rememberInvite(code: string) {
  try {
    sessionStorage.setItem(KEY, code)
  } catch {
    /* ignore */
  }
}
