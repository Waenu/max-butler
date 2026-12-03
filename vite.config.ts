import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// Auf GitHub Pages läuft die App unter /<Repo-Name>/. Der Workflow setzt BASE entsprechend.
const base = process.env.BASE ?? '/';
// Testversion: eigene Adresse (z. B. /max-butler/test/), eigene Daten, neue Funktionen zuerst nur hier sichtbar.
const test = process.env.VITE_TEST === '1';

export default defineConfig({
  base,
  plugins: [
    {
      // Symbol für iPhone/Browser-Tab der Testversion
      name: 'test-symbol',
      transformIndexHtml: (html: string) => (test ? html.replace('/icons/apple-touch-icon.png', '/icons/test-apple-touch-icon.png') : html),
    },
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: test ? 'Max Butler Test' : 'Max Butler',
        short_name: test ? 'MB Test' : 'Max Butler',
        description: 'Listen, Artikel und Vorräte für zwei Personen',
        lang: 'de-CH',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        theme_color: '#1E2432',
        background_color: '#F6F7F4',
        // Die Testversion hat ein rotes «TEST»-Band, damit man sie auf dem Home-Screen von der normalen App unterscheidet.
        icons: test
          ? [
              { src: 'icons/test-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icons/test-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icons/test-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ]
          : [
              { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: `${base}index.html`,
        // Die normale App darf die Seiten der Testversion (/test/) nicht mit ihrer eigenen Startseite beantworten.
        navigateFallbackDenylist: test || base === '/' ? [] : [new RegExp(`^${base}test/`)],
        // Symbole der Abos (von Google geholt) bleiben nach dem ersten Laden gespeichert, damit sie auch ohne Netz da sind.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/www\.google\.com\/s2\/favicons\?/,
            handler: 'CacheFirst',
            options: { cacheName: 'abo-symbole', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/t0\.gstatic\.com\/faviconV2\?/,
            handler: 'CacheFirst',
            options: { cacheName: 'abo-symbole-2', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
