import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Hunter's Shield web app (laptop + phone browser, installable as a PWA).
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      // Our own service worker (src/sw.ts). The generated one breaks in folders named with an apostrophe.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: "Hunter's Shield",
        short_name: "Hunter's Shield",
        description: 'The payment app that checks every payment for scams before you enter your PIN.',
        lang: 'en-IN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0A1A3F',
        theme_color: '#0A1A3F',
        categories: ['finance', 'security'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        // The models and the safety guide are kept too, so checks work with no internet. The text reader is
        // big, so it is saved only once someone uses it (see src/sw.ts).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'models/*.json'],
        globIgnores: ['ocr/**'],
      },
    }),
  ],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
})
