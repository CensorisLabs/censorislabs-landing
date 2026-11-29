import { defineConfig } from 'vite'

export default defineConfig({
  base: '/games/chronicle/',
  publicDir: false,
  build: { target: 'es2022', assetsInlineLimit: 0, sourcemap: false },
})
