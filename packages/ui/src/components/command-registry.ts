import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import {
  createCommandRegistry,
  normalizeShortcutString,
  type CommandContext,
  type CommandDefinition,
  type CommandExecutionRecord,
  type CommandRegistry,
  type ShortcutEventLike,
} from '@weimin96/wiui-interaction'
import type { CommandItem } from './command-center.js'

export {
  createCommandRegistry,
  normalizeShortcutString,
  type CommandContext,
  type CommandDefinition,
  type CommandExecutionRecord,
  type CommandRegistry,
  type ShortcutEventLike,
}

export type UseCommandRegistryOptions = {
  /** Bind a window keydown listener that executes matching enabled commands. Default false. */
  bindShortcuts?: boolean
  /** Allow shortcuts to fire while focus is inside input/textarea/select/contentEditable. Default false. */
  allowInInputs?: boolean
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

/**
 * React binding for `@weimin96/wiui-interaction`'s unified `CommandRegistry`.
 * Lets `CommandCenter`, toolbars, context menus, and keyboard shortcuts share one command source.
 */
export function useCommandRegistry<C extends CommandContext = CommandContext>(
  registry: CommandRegistry<C>,
  context?: C,
  options?: UseCommandRegistryOptions,
) {
  const bindShortcuts = options?.bindShortcuts ?? false
  const allowInInputs = options?.allowInInputs ?? false
  const versionRef = useRef(0)
  const contextRef = useRef(context)
  useEffect(() => {
    contextRef.current = context
  }, [context])

  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      registry.subscribe(() => {
        versionRef.current += 1
        onStoreChange()
      }),
    [registry],
  )
  const getSnapshot = useCallback(() => versionRef.current, [])
  const version = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const commands = useMemo(
    () => {
      void version
      return registry.list(context)
    },
    [registry, context, version],
  )

  const history = useMemo(
    () => {
      void version
      return registry.getHistory()
    },
    [registry, version],
  )

  useEffect(() => {
    if (!bindShortcuts || typeof window === 'undefined') return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!allowInInputs && isEditableElement(event.target)) return
      const matched = registry.matchShortcut(event, contextRef.current)
      if (!matched) return
      event.preventDefault()
      void registry.execute(matched.id, contextRef.current)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [registry, bindShortcuts, allowInInputs])

  const execute = useCallback(
    (id: string) => registry.execute(id, contextRef.current),
    [registry],
  )

  const cancel = useCallback((id: string) => registry.cancel(id), [registry])

  const canExecute = useCallback(
    (id: string) => registry.canExecute(id, contextRef.current),
    [registry],
  )

  const toCommandCenterItems = useCallback((): CommandItem[] => {
    return commands.map(cmd => ({
      id: cmd.id,
      label: cmd.title,
      description: cmd.description,
      group: cmd.group,
      shortcut: cmd.shortcut,
      keywords: cmd.keywords,
      disabled: !cmd.enabled,
      onSelect: () => {
        void registry.execute(cmd.id, contextRef.current)
      },
    }))
  }, [commands, registry])

  const activeScopes = useMemo(
    () => {
      void version
      return registry.getActiveScopes()
    },
    [registry, version],
  )

  const pushScope = useCallback((scope: string) => registry.pushScope(scope), [registry])
  const popScope = useCallback((scope: string) => registry.popScope(scope), [registry])

  return {
    commands,
    history,
    activeScopes,
    execute,
    cancel,
    canExecute,
    pushScope,
    popScope,
    toCommandCenterItems,
  }
}
