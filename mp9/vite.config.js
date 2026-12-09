import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Общий сайт на Vercel: приложение живёт по пути /mp9/
export default defineConfig({
  base: '/mp9/',
  plugins: [react()],
})