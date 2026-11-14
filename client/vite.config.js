import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // Las llamadas a /api se mandan al servidor Express
    proxy: { '/api': 'http://localhost:4000' },
  },
})
