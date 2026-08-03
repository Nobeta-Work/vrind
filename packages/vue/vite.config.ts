import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'vrind-vue',
    },
    rollupOptions: {
      external: ['vue', '@nobeta/vrind-core'],
    },
    cssCodeSplit: false,
  },
})
