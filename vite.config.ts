import clips from './src/narration/manifest.json'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{html,css,js,png,webp,woff2,svg,txt,bin,jpg}'],
        // Keep the original galleries offline on install. New imagery uses
        // content-addressed filenames and is cached only on first viewing.
        globIgnores: ['photography/field/**'],
        cleanupOutdatedCaches: true,
        // Only the 14 standard globe names are installed with the shell.
        additionalManifestEntries: Object.entries(clips)
          .filter(([id]) => /^geo\.[a-z-]+$/.test(id))
          .map(([, hash]) => ({
            url: 'narration/' + hash + '.mp3',
            revision: null,
          })),
        runtimeCaching: [
          {
            urlPattern: /\/photography\/field\/[\w-]+\.webp$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'little-atlas-field-photos-v1',
              expiration: { maxEntries: 100, purgeOnQuotaError: true },
            },
          },
          {
            urlPattern: /\/narration\/[0-9a-f]{20}\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'little-atlas-narration-v1',
              // Media elements often start with a two-byte probe. Keep one complete
              // response for offline use and let Workbox return the requested slice.
              plugins: [
                {
                  cachedResponseWillBeUsed: async ({
                    request,
                    cachedResponse,
                    cacheName,
                  }) => {
                    if (cachedResponse || !request.headers.has('range'))
                      return cachedResponse
                    const full = await fetch(request.url)
                    if (full.status === 200) {
                      try {
                        await (
                          await caches.open(cacheName)
                        ).put(request.url, full.clone())
                      } catch {
                        /* Storage may be full. Keep online playback available. */
                      }
                    }
                    return full
                  },
                },
              ],
              rangeRequests: true,
            },
          },
        ],
      },
      manifest: {
        name: 'Little Atlas',
        short_name: 'Little Atlas',
        start_url: './',
        display: 'standalone',
        theme_color: '#10253f',
        background_color: '#10253f',
        icons: [192, 512, 512].map((size, i) => ({
          src: size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
          purpose: i === 2 ? 'maskable' : 'any',
        })),
      },
    }),
  ],
})
