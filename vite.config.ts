import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Never inline assets as data: URLs. Vite's default 4 kB inline limit
    // turns the JetBrains Mono latin subset (~2.5 kB) into a data:font, which
    // the deployed CSP (font-src 'self') blocks — the site silently fell back
    // to another face and logged a console error under the real SWA config.
    assetsInlineLimit: 0,
  },
})
