import { defineConfig, defaultClientConditions } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { wiiPreviewPropsPlugin } from './preview-wrap-plugin'

export default defineConfig(({ command }) => ({
  base: process.env.WIUI_SITE_BASE || '/',
  plugins: [wiiPreviewPropsPlugin(), react(), tailwind()],
  resolve: command === 'serve'
    ? { conditions: ['wii-source', ...defaultClientConditions] }
    : {},
}))
