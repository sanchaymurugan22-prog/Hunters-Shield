import '@testing-library/jest-dom/vitest'
import '../i18n'

// jsdom has no scrolling; the router's scroll restoration calls it on every page change.
window.scrollTo = () => {}
