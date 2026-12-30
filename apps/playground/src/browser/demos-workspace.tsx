import type { DemoRegistry } from './types.js'
import { workspaceADemos } from './demos-workspace-a.js'
import { workspaceBDemos } from './demos-workspace-b.js'

export const workspaceDemos: DemoRegistry = {
  ...workspaceADemos,
  ...workspaceBDemos,
}
