import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// base './' + hash routing = works from any GitHub Pages sub-path.
export default defineConfig({
  base: './',
  // `npm run new` / `npm run mock` start their sandbox over when this changes, i.e. on every server start
  define: { __TT_SESSION__: JSON.stringify(String(Date.now())) },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'TT-Tips: table tennis tactics',
        short_name: 'TT-Tips',
        description: 'Step-by-step table tennis match plans that learn from your feedback.',
        theme_color: '#0f380f',
        background_color: '#9bbc0f',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Latin and Hebrew font subsets are precached (offline at the club); other scripts load on demand
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*-latin-*-normal-*.woff2', '**/*-hebrew-*-normal-*.woff2'],
        globIgnores: ['**/*-latin-ext-*', '**/rubik-latin-*', '**/amatic-sc-latin-*'],
        runtimeCaching: [{ urlPattern: /\.woff2?$/, handler: 'CacheFirst', options: { cacheName: 'fonts', expiration: { maxEntries: 40 } } }],
      },
    }),
  ],
  build: { target: 'es2022', sourcemap: true },
});
