import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'maskable-icon.png',
        ],
        manifest: {
          id: '/',
          name: 'Aditya Online Centre — Digital Services & Cyber Cafe',
          short_name: 'Aditya Online',
          description:
            'Trusted online digital services & cyber cafe for Kateya, Gopalganj, Bihar. Resume, Biodata, PDF tools, Government Form & Scholarship assistance.',
          theme_color: '#fbf6ed',
          background_color: '#fbf6ed',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          categories: ['productivity', 'utilities', 'business', 'education'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'maskable-icon.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Browse Digital Services',
              short_name: 'Services',
              description: 'Browse all online services in Kateya, Bihar',
              url: '/services',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }],
            },
            {
              name: 'Track Service Order',
              short_name: 'Track Order',
              description: 'Check live status & download completed PDF documents',
              url: '/?view=track-order',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }],
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff2}'],
          globIgnores: ['**/assets/tiles/**','**/assets/banners/**','**/es-*.js','**/assets/services/**/*.webp','**/assets/paper-studio/**/*.webp','**/LiveDraftPreviewModal-*.js','**/ExamRadarSection-*.js','**/popular-*.webp','**/pdf.worker*','**/pdf-*.js','**/AdminDashboardView-*.js','**/ProjectBackupModal-*.js','**/downloads/**','**/*.png','**/*-vietnamese-*.woff2','**/*-latin-ext-*.woff2'],
          // Keep the offline document under a separate cache key. All public
          // homepage URLs then request the current Vercel release when online.
          navigateFallback: null,
          manifestTransforms: [async entries => ({
            manifest: entries.map(entry => entry.url === 'index.html'
              ? { ...entry, url: 'index.html?offline-shell' }
              : entry),
            warnings: [],
          })],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
          // Only public illustrations. Never cache order, invoice or API responses here.
          {
            urlPattern: ({url,sameOrigin})=>sameOrigin &&
              /^\/assets\/(services|paper-studio|tiles|banners)\/(?!popular-)[a-z0-9_/-]+\.webp$/i.test(url.pathname),
            handler:'StaleWhileRevalidate',
            options:{cacheName:'aoc-public-art-v1',expiration:{maxEntries:100,maxAgeSeconds:604800},cacheableResponse:{statuses:[200]}},
          },
            // Fetch below-fold illustrations only when the visitor approaches the cards.
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin &&
                /^\/assets\/services\/popular-[a-z-]+\.webp$/.test(url.pathname),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'popular-illustrations',
                expiration: { maxEntries: 12, maxAgeSeconds: 30 * 24 * 60 * 60 },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: ({ request, url, sameOrigin }) =>
                sameOrigin && request.mode === 'navigate' &&
                (/^\/(hi\/?)?(services(\/[a-z0-9-]+)?|terms|privacy|contact)?$/.test(url.pathname) ||
                  ['/index.html', '/downloads/paper-studio'].includes(url.pathname)),
              handler: 'NetworkOnly',
              options: {
                precacheFallback: { fallbackURL: 'index.html?offline-shell' },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
    ],
    build: {
      rolldownOptions: { output: { codeSplitting: { groups: [
        { name: 'firebase', test: /node_modules\/(?:@firebase|firebase)\// },
        { name: 'react-vendor', test: /node_modules\/(?:react-dom|react|scheduler)\// },
      ] } } },
    },
    resolve: {
      alias: {
        '@': import.meta.dirname,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

