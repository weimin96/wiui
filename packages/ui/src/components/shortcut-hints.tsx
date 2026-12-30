import { createContext, useContext, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useModifierKey } from './modifier-key.js'

const ShortcutHintsContext = createContext(false)

export type ShortcutHintsProviderProps = {
  children: ReactNode
  /** Disable hint revelation without removing the provider. */
  enabled?: boolean
}

function ShortcutHintsProvider({ children, enabled = true }: ShortcutHintsProviderProps) {
  const meta = useModifierKey('meta')
  const control = useModifierKey('control')
  return (
    <ShortcutHintsContext.Provider value={enabled && (meta || control)}>
      {children}
    </ShortcutHintsContext.Provider>
  )
}

export type ShortcutHintProps = {
  /** Shortcut text or individual keycaps, e.g. "⌘S" or ["⌘", "S"]. */
  keys: string | string[]
  /** Badge overlays the parent corner; inline flows within the parent (e.g. menu items). */
  variant?: 'badge' | 'inline'
  className?: string
}

function ShortcutHint({ keys, variant = 'badge', className }: ShortcutHintProps) {
  const active = useContext(ShortcutHintsContext)
  const parts = Array.isArray(keys) ? keys : [keys]
  return (
    <kbd
      className={cn('wii-shortcut-hint', className)}
      data-variant={variant}
      data-active={active ? '' : undefined}
      aria-hidden={active ? undefined : true}
    >
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>{part}</span>
      ))}
    </kbd>
  )
}

export const ShortcutHints = {
  Provider: ShortcutHintsProvider,
  Hint: ShortcutHint,
}
