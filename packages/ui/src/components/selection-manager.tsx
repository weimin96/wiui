import { createContext, useCallback, useContext, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'

export interface SelectionManagerValue {
  selectedIds: string[]
  isSelected: (id: string) => boolean
  select: (id: string, opts?: { additive?: boolean; rangeFromOrderedIds?: string[] }) => void
  selectAll: (ids: string[]) => void
  clear: () => void
}

const SelectionContext = createContext<SelectionManagerValue | null>(null)

export interface SelectionManagerProps extends HTMLAttributes<HTMLDivElement> {
  orderedIds?: string[]
  selectedIds?: string[]
  defaultSelectedIds?: string[]
  onSelectedIdsChange?: (ids: string[]) => void
  showToolbar?: boolean
  children?: ReactNode
}

export function useSelectionManager(): SelectionManagerValue {
  const ctx = useContext(SelectionContext)
  if (!ctx) {
    throw new Error('useSelectionManager must be used within a SelectionManager')
  }
  return ctx
}

export function SelectionManager({
  orderedIds = [],
  selectedIds: controlledIds,
  defaultSelectedIds = [],
  onSelectedIdsChange,
  showToolbar = true,
  className,
  children,
  ...rest
}: SelectionManagerProps) {
  const [innerIds, setInnerIds] = useState<string[]>(defaultSelectedIds)
  const [anchorId, setAnchorId] = useState<string | null>(null)

  const selectedIds = controlledIds ?? innerIds

  const setIds = useCallback(
    (next: string[]) => {
      if (controlledIds === undefined) setInnerIds(next)
      onSelectedIdsChange?.(next)
    },
    [controlledIds, onSelectedIdsChange],
  )

  const select = useCallback(
    (id: string, opts?: { additive?: boolean; rangeFromOrderedIds?: string[] }) => {
      const order = opts?.rangeFromOrderedIds ?? orderedIds
      if (opts?.rangeFromOrderedIds && anchorId && order.includes(anchorId) && order.includes(id)) {
        const a = order.indexOf(anchorId)
        const b = order.indexOf(id)
        const slice = order.slice(Math.min(a, b), Math.max(a, b) + 1)
        setIds(Array.from(new Set([...selectedIds, ...slice])))
        return
      }
      setAnchorId(id)
      if (opts?.additive) {
        setIds(selectedIds.includes(id) ? selectedIds.filter(x => x !== id) : [...selectedIds, id])
      } else {
        setIds([id])
      }
    },
    [anchorId, orderedIds, selectedIds, setIds],
  )

  const selectAll = useCallback((ids: string[]) => setIds(Array.from(new Set(ids))), [setIds])
  const clear = useCallback(() => {
    setAnchorId(null)
    setIds([])
  }, [setIds])

  const value = useMemo<SelectionManagerValue>(
    () => ({
      selectedIds,
      isSelected: id => selectedIds.includes(id),
      select,
      selectAll,
      clear,
    }),
    [clear, select, selectAll, selectedIds],
  )

  return (
    <SelectionContext.Provider value={value}>
      <div className={cn('wii-selection-manager', className)} {...rest}>
        {showToolbar && (
          <div className="wii-selection-manager-bar" role="toolbar" aria-label="Selection controls">
            <span className="wii-selection-manager-count">{selectedIds.length} selected</span>
            <div className="wii-selection-manager-actions">
              {orderedIds.length > 0 && (
                <Button size="xs" variant="outline" className="wii-selection-manager-btn" onClick={() => selectAll(orderedIds)}>
                  Select All
                </Button>
              )}
              <Button
                size="xs"
                variant="outline"
                className="wii-selection-manager-btn"
                disabled={selectedIds.length === 0}
                onClick={clear}
              >
                Clear
              </Button>
            </div>
          </div>
        )}
        {children}
      </div>
    </SelectionContext.Provider>
  )
}
