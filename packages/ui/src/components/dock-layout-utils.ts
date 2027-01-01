import type { DockTree } from '@weimin96/wiui-interaction'

export interface VersionedDockLayout {
  schemaVersion: number
  tree: DockTree
  savedAt: string
}

export type DockLayoutMigrator = (tree: DockTree, fromVersion: number) => DockTree

export function serializeDockLayoutVersioned(tree: DockTree, schemaVersion = 1): VersionedDockLayout {
  return {
    schemaVersion,
    tree,
    savedAt: new Date().toISOString(),
  }
}

export function migrateDockLayout(
  payload: VersionedDockLayout,
  targetVersion: number,
  migrations: Record<number, DockLayoutMigrator>,
): VersionedDockLayout {
  let version = payload.schemaVersion
  let tree = payload.tree
  while (version < targetVersion) {
    const migrate = migrations[version]
    if (migrate) {
      tree = migrate(tree, version)
    }
    version += 1
  }
  return {
    schemaVersion: version,
    tree,
    savedAt: payload.savedAt,
  }
}

export interface WorkspaceLayoutStore {
  getActiveWorkspace: () => string
  listWorkspaces: () => string[]
  getLayout: (workspaceId?: string) => DockTree | undefined
  saveLayout: (workspaceId: string, tree: DockTree) => void
  switchWorkspace: (workspaceId: string) => DockTree | undefined
  deleteWorkspace: (workspaceId: string) => boolean
}

export function createWorkspaceLayoutStore(
  initialWorkspaces: Record<string, DockTree> = {},
  initialActive = Object.keys(initialWorkspaces)[0] ?? 'default',
): WorkspaceLayoutStore {
  const layouts = new Map<string, DockTree>(Object.entries(initialWorkspaces))
  let active = initialActive

  return {
    getActiveWorkspace: () => active,
    listWorkspaces: () => Array.from(layouts.keys()),
    getLayout: workspaceId => layouts.get(workspaceId ?? active),
    saveLayout: (workspaceId, tree) => {
      layouts.set(workspaceId, tree)
    },
    switchWorkspace: workspaceId => {
      active = workspaceId
      return layouts.get(workspaceId)
    },
    deleteWorkspace: workspaceId => {
      if (workspaceId === active) return false
      return layouts.delete(workspaceId)
    },
  }
}
