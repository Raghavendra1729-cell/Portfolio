import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In development the backend runs separately (npm start), so /api is passed on to it.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: 'http://localhost:7860', changeOrigin: true } } },
})
