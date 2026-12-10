import { useSyncExternalStore } from 'react'

/** True while the CSS media query matches; updates when the window is resized. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => (typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false),
    () => false,
  )
}

/** The laptop layout starts at 1024px, the same breakpoint as Tailwind's `lg`. */
export const useIsLaptop = () => useMediaQuery('(min-width: 1024px)')
