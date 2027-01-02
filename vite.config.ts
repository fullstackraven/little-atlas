import { publishedPhotography, inventory } from './scripts/inventory.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [
    react(),
    publishedPhotography,
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'scripts',
      filename: 'sw.js',
      includeManifestIcons: false,
      injectManifest: {
        globPatterns: ['**/*.{html,css,js,png,webp,woff2,svg,txt,bin,jpg,mp3}'],
        manifestTransforms: [inventory],
      },
      manifest: {
        name: 'Little Atlas',
        short_name: 'Little Atlas',
        // Let identity default to the resolved start URL on either Pages mount.
        start_url: './',
        scope: './',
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
