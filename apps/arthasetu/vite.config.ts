import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// A relative base keeps the same build working from file:// in Electron,
// from the Capacitor asset host on Android, and from a hosted sub-path.
export default defineConfig({ base: './', plugins: [react()] })
