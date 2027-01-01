import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { workspaceAliases } from '../scripts/workspace-source-aliases.mjs'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  resolve: command === 'serve' ? { alias: workspaceAliases } : {},
}))
