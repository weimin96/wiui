import { defineConfig, defaultClientConditions, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

/**
 * Playground-only transform: wraps runtime imports from `@wii/ui` inside `demos-*.tsx`
 * so the API table's live prop editor can inject prop overrides into any component demo
 * without modifying `@wii/ui` production code.
 */
function wiiPreviewPropsPlugin(): Plugin {
  return {
    name: 'wii-preview-props-bridge',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/apps\/playground\/src\/browser\/demos-[^/]+\.tsx$/.test(id)) return null
      if (!code.includes("'@wii/ui'") && !code.includes('"@wii/ui"')) return null

      let injected = false
      const transformed = code.replace(
        /import\s*\{([^}]*)\}\s*from\s*['"]@wii\/ui['"]/g,
        (_full, specifiers: string) => {
          const items = specifiers
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
          const importParts: string[] = []
          const wrapLines: string[] = []

          for (const item of items) {
            if (/^type\s+/.test(item)) {
              importParts.push(item)
              continue
            }
            const asMatch = /^(\w+)\s+as\s+(\w+)$/.exec(item)
            const imported = asMatch ? asMatch[1]! : item
            const local = asMatch ? asMatch[2]! : item
            const alias = `__wii_raw_${local}`
            importParts.push(`${imported} as ${alias}`)
            wrapLines.push(`const ${local} = __wrapPreview(${alias}, '${imported}')`)
          }

          injected = true
          return `import { ${importParts.join(', ')} } from '@wii/ui'\n${wrapLines.join('\n')}`
        },
      )

      if (!injected) return null
      return {
        code: `import { __wrapPreview } from './preview-props-context.js'\n${transformed}`,
        map: null,
      }
    },
  }
}

export default defineConfig(({ command }) => ({
  plugins: [wiiPreviewPropsPlugin(), react(), tailwind()],
  resolve: command === 'serve'
    ? { conditions: ['wii-source', ...defaultClientConditions] }
    : {},
}))
