import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Общий сайт на Vercel: приложение живёт по пути /mp8/
export default defineConfig({
  base: '/mp8/',
  plugins: [react()],
})
