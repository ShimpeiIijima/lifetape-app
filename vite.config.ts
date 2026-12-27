import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { imagetools } from 'vite-imagetools'
import { VitePWA } from 'vite-plugin-pwa'

// base を相対にしてあるので、GitHub Pages のようなサブフォルダでもそのまま動く
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    imagetools(),
    VitePWA({
      // 新しい版は裏で受け取って、次に開いた時から使う。開いている途中のページは読み直さない（src/boot.ts）
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon-192.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,avif,webp,png,jpg}'], maximumFileSizeToCacheInBytes: 4_000_000,
        // 書体は数が多いので先には入れず、一度使ったものを端末に残す（電波がなくても同じ字で出る）
        runtimeCaching: [{ urlPattern: /\.woff2$/, handler: 'CacheFirst', options: { cacheName: 'fonts', expiration: { maxEntries: 600 } } }],
      },
      manifest: {
        name: 'LIFETAPE',
        short_name: 'LIFETAPE',
        description: '過去の経験を振り返り、自分の基準を言葉にする',
        lang: 'ja',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f1efea',
        theme_color: '#f1efea',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
