import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Общий сайт на Vercel: приложение живёт по пути /mp7/
export default defineConfig({
  base: '/mp7/',
  plugins: [react()],
})
