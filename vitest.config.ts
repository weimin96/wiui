import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { workspaceAliases } from './scripts/workspace-source-aliases.mjs'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: workspaceAliases,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}', 'packages/**/*.test.{ts,tsx}'],
  },
})
