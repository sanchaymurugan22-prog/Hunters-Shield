/// <reference lib="webworker" />
/**
 * Hunter's Shield service worker: keeps the app's own files on the device so it opens instantly
 * and works offline. Payment and safety data are never cached: every API call goes to the network.
 *
 * Written by hand (vite-plugin-pwa "injectManifest") instead of generated, so the build also works
 * in folders whose names contain an apostrophe, such as "Hunter's Shield".
 */
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// Any page address (/history, /pay/amount, ...) opens the app shell, except the API.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }))

// The screenshot reader and its languages: saved the first time they are used.
registerRoute(
  ({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/ocr/'),
  async ({ request }) => {
    const cache = await caches.open('ocr-v1')
    const saved = await cache.match(request)
    if (saved) return saved
    const fresh = await fetch(request)
    if (fresh.ok) await cache.put(request, fresh.clone())
    return fresh
  },
)

// The "new version ready" prompt asks before switching, so no payment is interrupted.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})
