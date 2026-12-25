import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'
import '../i18n'

// Screens load on demand; a slower computer can need more than the usual one second.
configure({ asyncUtilTimeout: 8000 })

// jsdom has no scrolling; the router's scroll restoration calls it on every page change.
window.scrollTo = () => {}

// Tests check the phone layout unless they say otherwise. (Newer jsdom versions answer as a 1024px screen.)
window.matchMedia = (query: string) =>
  Object.assign(new EventTarget(), { matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {} }) as MediaQueryList
