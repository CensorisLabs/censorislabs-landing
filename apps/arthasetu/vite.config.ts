import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative asset URLs, so the same build works from http(s) and from the
// file:// page the Windows shell loads.
export default defineConfig({ base: './', plugins: [react()] })
