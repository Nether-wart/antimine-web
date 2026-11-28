import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'generateSW',
      registerType: 'autoUpdate',
      injectRegister: 'inline',
      // The app ships its own relative manifest so it also works under a sub-path.
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,woff,svg,png,webp,webmanifest}'],
        globIgnores: ['**/*.rgba'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  base: './',
})
