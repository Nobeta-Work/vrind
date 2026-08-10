import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  publicDir: resolve(__dirname, '../../public'),
  resolve: {
    // Consume workspace packages through their public exports without requiring
    // prebuilt dist files. Published consumers continue to use the dist entry.
    conditions: ['vrind-source'],
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    fs: {
      allow: [resolve(__dirname, '../..')],
    },
  },
  base: '/vrind/',
})
