import { defineConfig, defaultClientConditions } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  resolve:
    command === 'serve'
      ? { conditions: ['wii-source', ...defaultClientConditions] }
      : {},
}))
