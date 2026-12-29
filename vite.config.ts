/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  server: {
    allowedHosts: true,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'ThanhÂm Studio — Luyện Giọng Giao Tiếp',
        short_name: 'ThanhÂm',
        description:
          'Web App luyện giọng nói giao tiếp tiếng Việt 14 ngày với Web Audio API thời gian thực.',
        theme_color: '#0F766E',
        background_color: '#F8FAFC',
        display: 'standalone',
        lang: 'vi',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,woff2}'],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
