import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// Two builds:
//  npm run build         → dist/         website / installable PWA (GitHub Pages, any web host)
//  npm run build:claude  → dist-claude/  the version that runs inside Claude as an artifact page
//                                        (no service worker: Claude pages can't use one)
const inClaude = process.env.VITE_TARGET === 'claude';

// Claude artifact pages need a short description for search, right after <title>.
const claudePage = {
  name: 'claude-page',
  transformIndexHtml: (html) =>
    html
      .replace('</title>', '</title>\n    <meta name="claude:search" content="Whisky tasting journal: log drams at festivals, tastings and at home with photos, notes, scores and label reading." />')
      .replace(/\s*<meta name="apple-mobile-web-app[^>]*>/g, '')
};

// base './' keeps the build working on GitHub Pages (/whisky-journal/) and on any other host.
export default defineConfig({
  base: './',
  build: inClaude ? { outDir: 'dist-claude' } : {},
  plugins: [
    svelte(),
    inClaude ? claudePage : VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,wasm}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024
      },
      manifest: {
        name: 'Whisky Journal',
        short_name: 'Whisky',
        description: 'Remember every dram: events, photos, tasting notes and prices.',
        theme_color: '#2b1a0e',
        background_color: '#1a1009',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ]
});
