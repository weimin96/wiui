import { defineConfig, defaultClientConditions } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwind()],
  resolve: command === 'serve'
    ? { conditions: ['wii-source', ...defaultClientConditions] }
    : {},
}))
