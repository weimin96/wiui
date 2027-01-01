import { fileURLToPath } from 'node:url'

const uiRoot = fileURLToPath(new URL('../packages/ui/src/', import.meta.url))
const interactionEntry = fileURLToPath(new URL('../packages/interaction/src/index.ts', import.meta.url))

/**
 * Workspace-only source aliases. They replace the former `wii-source` export
 * condition so published package.json files never point at files missing from
 * the npm tarball, while local dev/tests still resolve live source.
 */
export const workspaceAliases = [
  { find: /^@weimin96\/wiui$/, replacement: `${uiRoot}index.tsx` },
  { find: /^@weimin96\/wiui\/locale\/(zh-CN|en-US|ja-JP|ar-SA)$/, replacement: `${uiRoot}locales/$1.ts` },
  { find: /^@weimin96\/wiui\/([a-z0-9-]+)$/, replacement: `${uiRoot}entries/$1.ts` },
  { find: /^@weimin96\/wiui-interaction$/, replacement: interactionEntry },
]
