import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The store is built into dist/ next to the catalog the indexer writes there.
// In dev, dist/ is served as is, so `npm run index` once gives the store real data.
export default defineConfig(({ command }) => ({
  root: 'web',
  base: './',
  plugins: [react()],
  publicDir: command === 'serve' ? '../dist' : 'public',
  // The Spanish store is its own page at es/, so search engines index it apart from the English one.
  build: {
    outDir: '../dist',
    emptyOutDir: false,
    rollupOptions: { input: { main: 'web/index.html', es: 'web/es/index.html' } },
  },
}))
