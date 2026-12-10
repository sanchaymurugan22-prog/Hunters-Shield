/**
 * What the person has told us so far during sign-up, kept only for this browser tab
 * (sessionStorage) so a page refresh does not lose it. Passwords and PINs are never kept here.
 */
export interface OnboardingDraft {
  name?: string
  email?: string
  mobile?: string
  bankCode?: string
}

const KEY = 'hs.onboarding'

export function readDraft(): OnboardingDraft {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as OnboardingDraft
  } catch {
    return {}
  }
}

export function saveDraft(update: OnboardingDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...readDraft(), ...update }))
  } catch {
    // Private browsing can block storage; sign-up still works, it just won't survive a refresh.
  }
}
