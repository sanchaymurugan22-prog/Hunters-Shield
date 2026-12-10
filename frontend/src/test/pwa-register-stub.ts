// Stand-in for 'virtual:pwa-register/react' in tests (the real module only exists in Vite builds).
export function useRegisterSW() {
  const noop = () => {}
  return {
    needRefresh: [false, noop] as const,
    offlineReady: [false, noop] as const,
    updateServiceWorker: async () => {},
  }
}
