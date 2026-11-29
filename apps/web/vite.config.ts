import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Newsprint paper, matching the app background.
const THEME = '#f5eedf'

// Busts the persisted offline query cache whenever a new build ships.
process.env.VITE_BUILD_ID ??= new Date().toISOString()

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      // Pangolin's session cookie must accompany the manifest request.
      useCredentials: true,
      includeAssets: [
        'favicon.ico',
        'apple-touch-icon-180x180.png',
        'logo-mark.png',
      ],
      manifest: {
        name: 'Who Said It',
        short_name: 'Who Said It',
        description: 'Our quotes, with context.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: THEME,
        background_color: THEME,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff2}'],
        // The full-size logo only feeds the icon generator.
        globIgnores: ['logo.png'],
        navigateFallback: '/index.html',
        // API calls, health checks and the sign-in bounce must reach the network.
        navigateFallbackDenylist: [/^\/api\//, /^\/health/, /^\/signin/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Reads: fresh when online, last good response when offline.
            urlPattern: ({ url, request, sameOrigin }) =>
              sameOrigin &&
              request.method === 'GET' &&
              url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-reads',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 300, maxAgeSeconds: 7 * 24 * 60 * 60 },
              // Never cache Pangolin login pages or redirects in place of data.
              cacheableResponse: {
                statuses: [200],
                headers: { 'content-type': 'application/json' },
              },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:3001',
      '/health': 'http://localhost:3001',
      '/signin': 'http://localhost:3001',
    },
  },
  test: {
    name: 'web',
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['./test/setup.ts'],
    css: false,
  },
})
