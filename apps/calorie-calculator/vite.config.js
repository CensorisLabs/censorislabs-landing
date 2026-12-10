import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// A relative base keeps the same build working from file:// in Electron,
// from the Capacitor asset host on Android, and from a hosted sub-path.
export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
})
