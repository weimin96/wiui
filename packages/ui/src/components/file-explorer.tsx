import { useMemo, useState, type HTMLAttributes } from 'react'
import { cn } from './cn.js'
import { Input } from './input.js'

export interface FileExplorerEntry {
  id: string
  name: string
  kind: 'folder' | 'file'
  sizeBytes?: number
  updatedAt?: string
  children?: FileExplorerEntry[]
}

export interface FileExplorerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  entries: FileExplorerEntry[]
  selectedId?: string
  onSelectEntry?: (entry: FileExplorerEntry) => void
  onOpenEntry?: (entry: FileExplorerEntry) => void
}

function findFolderPath(entries: FileExplorerEntry[], targetId: string): FileExplorerEntry[] | null {
  for (const entry of entries) {
    if (entry.id === targetId && entry.kind === 'folder') return [entry]
    if (entry.children) {
      const sub = findFolderPath(entry.children, targetId)
      if (sub) return [entry, ...sub]
    }
  }
  return null
}

function formatBytes(size?: number) {
  if (size === undefined) return '—'
  if (size < 1024) return `${size} B`
  return `${(size / 1024).toFixed(1)} KB`
}

export function FileExplorer({
  entries,
  selectedId,
  onSelectEntry,
  onOpenEntry,
  className,
  ...rest
}: FileExplorerProps) {
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'name' | 'size'>('name')

  const breadcrumb = useMemo(
    () => (currentFolderId ? findFolderPath(entries, currentFolderId) ?? [] : []),
    [entries, currentFolderId],
  )

  const currentFolder = breadcrumb[breadcrumb.length - 1]
  const visibleEntries = useMemo(() => {
    const base = currentFolder ? currentFolder.children ?? [] : entries
    const q = query.trim().toLowerCase()
    const filtered = q ? base.filter(e => e.name.toLowerCase().includes(q)) : base
    return [...filtered].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1
      if (sortBy === 'size') return (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0)
      return a.name.localeCompare(b.name)
    })
  }, [currentFolder, entries, query, sortBy])

  const folders = useMemo(() => entries.filter(e => e.kind === 'folder'), [entries])

  const handleActivate = (entry: FileExplorerEntry) => {
    if (entry.kind === 'folder') {
      setCurrentFolderId(entry.id)
    } else {
      onOpenEntry?.(entry)
    }
  }

  return (
    <section className={cn('wii-file-explorer', className)} aria-label="File Explorer" {...rest}>
      <header className="wii-file-explorer-head">
        <nav className="wii-file-explorer-crumbs" aria-label="Path">
          <button type="button" className="wii-file-explorer-crumb" onClick={() => setCurrentFolderId(null)}>
            Root
          </button>
          {breadcrumb.map(folder => (
            <button
              key={folder.id}
              type="button"
              className="wii-file-explorer-crumb"
              onClick={() => setCurrentFolderId(folder.id)}
            >
              / {folder.name}
            </button>
          ))}
        </nav>
        <div className="wii-file-explorer-tools">
          <Input
            type="search"
            size="sm"
            className="wii-file-explorer-search"
            aria-label="Filter files"
            placeholder="Filter..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button
            type="button"
            className="wii-file-explorer-sort"
            onClick={() => setSortBy(s => (s === 'name' ? 'size' : 'name'))}
          >
            Sort: {sortBy}
          </button>
        </div>
      </header>
      <div className="wii-file-explorer-body">
        <aside className="wii-file-explorer-sidebar" aria-label="Folders">
          <button
            type="button"
            className="wii-file-explorer-folder-btn"
            data-active={currentFolderId === null ? '' : undefined}
            onClick={() => setCurrentFolderId(null)}
          >
            Root
          </button>
          {folders.map(folder => (
            <button
              key={folder.id}
              type="button"
              className="wii-file-explorer-folder-btn"
              data-active={currentFolderId === folder.id ? '' : undefined}
              onClick={() => setCurrentFolderId(folder.id)}
            >
              {folder.name}
            </button>
          ))}
        </aside>
        <ul className="wii-file-explorer-list">
          {visibleEntries.length === 0 ? (
            <li className="wii-file-explorer-empty">No files found</li>
          ) : (
            visibleEntries.map(entry => (
              <li
                key={entry.id}
                className="wii-file-explorer-row"
                data-selected={selectedId === entry.id ? '' : undefined}
              >
                <button
                  type="button"
                  className="wii-file-explorer-row-btn"
                  onClick={() => onSelectEntry?.(entry)}
                  onDoubleClick={() => handleActivate(entry)}
                >
                  <span className="wii-file-explorer-kind">{entry.kind === 'folder' ? 'DIR' : 'FILE'}</span>
                  <span className="wii-file-explorer-name">{entry.name}</span>
                  <span className="wii-file-explorer-size">{formatBytes(entry.sizeBytes)}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  )
}
