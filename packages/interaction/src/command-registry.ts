/**
 * Unified workspace command registry for sharing actions across CommandCenter,
 * Toolbar, ContextMenu, Keyboard Shortcuts, and AI Suggested Actions.
 */

export type CommandContext = Record<string, unknown>

export type CommandExecutionRecord = {
  id: string
  timestamp: number
  status: 'completed' | 'failed' | 'cancelled'
  error?: string
}

export type CommandDefinition<C extends CommandContext = CommandContext> = {
  id: string
  title: string
  group?: string
  description?: string
  /** Normalized keybinding string such as "Mod+K", "Shift+Alt+P", or "Escape". */
  shortcut?: string
  keywords?: string[]
  /** Optional scope(s) in which this command is active (e.g. "editor", "grid", "modal"). Omit or use "global" for always-active commands. */
  scope?: string | string[]
  /** Priority tie-breaker when multiple commands share the same shortcut in the same scope. Higher wins. Default 0. */
  priority?: number
  /** Predicate returning whether the command is currently enabled/available. */
  when?: (context: C) => boolean
  /** Command handler; may be synchronous or async. Receives an AbortSignal for cancellation. */
  run: (context: C, options: { signal: AbortSignal }) => void | Promise<void>
}

export type ShortcutEventLike = {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

export type CommandRegistry<C extends CommandContext = CommandContext> = {
  register(command: CommandDefinition<C>): () => void
  unregister(id: string): boolean
  get(id: string): CommandDefinition<C> | undefined
  list(context?: C): Array<CommandDefinition<C> & { enabled: boolean }>
  canExecute(id: string, context?: C): boolean
  execute(id: string, context?: C): Promise<CommandExecutionRecord>
  cancel(id: string): boolean
  matchShortcut(event: ShortcutEventLike, context?: C): CommandDefinition<C> | undefined
  /** Push a command scope onto the active scope stack (most recent scope takes precedence). Returns a disposer that pops it. */
  pushScope(scope: string): () => void
  /** Remove the most recent occurrence of a scope from the active scope stack. */
  popScope(scope: string): boolean
  /** Snapshot of active scopes from lowest to highest precedence. */
  getActiveScopes(): ReadonlyArray<string>
  getHistory(): ReadonlyArray<CommandExecutionRecord>
  subscribe(listener: () => void): () => void
}

export function normalizeShortcutString(raw: string): string {
  const parts = raw
    .split('+')
    .map(p => p.trim())
    .filter(Boolean)
  const mods = new Set<string>()
  let mainKey = ''
  for (const part of parts) {
    const lower = part.toLowerCase()
    if (lower === 'mod' || lower === 'cmdorctrl') mods.add('mod')
    else if (lower === 'ctrl' || lower === 'control') mods.add('ctrl')
    else if (lower === 'meta' || lower === 'cmd' || lower === 'command') mods.add('meta')
    else if (lower === 'alt' || lower === 'option') mods.add('alt')
    else if (lower === 'shift') mods.add('shift')
    else mainKey = lower
  }
  const ordered = ['mod', 'ctrl', 'meta', 'alt', 'shift'].filter(m => mods.has(m))
  if (mainKey) ordered.push(mainKey)
  return ordered.join('+')
}

function eventMatchesShortcut(event: ShortcutEventLike, shortcut: string): boolean {
  const norm = normalizeShortcutString(shortcut)
  if (!norm) return false
  const parts = norm.split('+')
  const key = parts[parts.length - 1]
  const mods = new Set(parts.slice(0, -1))

  if (event.key.toLowerCase() !== key) return false

  const hasMod = Boolean(event.metaKey || event.ctrlKey)
  if (mods.has('mod')) {
    if (!hasMod) return false
  } else {
    if (Boolean(event.ctrlKey) !== mods.has('ctrl')) return false
    if (Boolean(event.metaKey) !== mods.has('meta')) return false
  }
  if (Boolean(event.altKey) !== mods.has('alt')) return false
  if (Boolean(event.shiftKey) !== mods.has('shift')) return false
  return true
}

export function createCommandRegistry<C extends CommandContext = CommandContext>(options?: {
  maxHistory?: number
}): CommandRegistry<C> {
  const maxHistory = options?.maxHistory ?? 100
  const commands = new Map<string, CommandDefinition<C>>()
  const activeControllers = new Map<string, AbortController>()
  let activeScopes: string[] = []
  let history: CommandExecutionRecord[] = []
  const listeners = new Set<() => void>()

  const notify = () => {
    for (const listener of [...listeners]) listener()
  }

  const pushHistory = (record: CommandExecutionRecord) => {
    history = [...history.slice(-(maxHistory - 1)), record]
    notify()
  }

  const resolveEffectiveScopes = (context?: C): string[] => {
    const ctx = context as Record<string, unknown> | undefined
    const extra: string[] = []
    if (typeof ctx?.scope === 'string' && ctx.scope) extra.push(ctx.scope)
    if (Array.isArray(ctx?.scopes)) {
      for (const s of ctx.scopes) {
        if (typeof s === 'string' && s) extra.push(s)
      }
    }
    return extra.length > 0 ? [...activeScopes, ...extra] : activeScopes
  }

  /** Returns -1 if command is out of scope, 0 for global, or >= 1 for highest matching active scope rank. */
  const getScopeRank = (cmd: CommandDefinition<C>, context?: C): number => {
    if (!cmd.scope) return 0
    const scopes = Array.isArray(cmd.scope) ? cmd.scope : [cmd.scope]
    if (scopes.length === 0 || scopes.includes('global')) return 0
    const effective = resolveEffectiveScopes(context)
    let best = -1
    for (const s of scopes) {
      const idx = effective.lastIndexOf(s)
      if (idx !== -1 && idx + 1 > best) best = idx + 1
    }
    return best
  }

  const isEnabled = (cmd: CommandDefinition<C>, context?: C): boolean => {
    if (getScopeRank(cmd, context) < 0) return false
    if (!cmd.when) return true
    return Boolean(cmd.when((context ?? {}) as C))
  }

  return {
    register(command) {
      commands.set(command.id, command)
      notify()
      return () => {
        if (commands.get(command.id) === command) {
          commands.delete(command.id)
          notify()
        }
      }
    },

    unregister(id) {
      const deleted = commands.delete(id)
      if (deleted) notify()
      return deleted
    },

    get(id) {
      return commands.get(id)
    },

    list(context) {
      return Array.from(commands.values()).map(cmd => ({
        ...cmd,
        enabled: isEnabled(cmd, context),
      }))
    },

    canExecute(id, context) {
      const cmd = commands.get(id)
      if (!cmd) return false
      return isEnabled(cmd, context)
    },

    async execute(id, context) {
      const cmd = commands.get(id)
      if (!cmd || !isEnabled(cmd, context)) {
        const record: CommandExecutionRecord = {
          id,
          timestamp: Date.now(),
          status: 'cancelled',
          error: cmd ? 'Command is disabled in current context' : `Unknown command "${id}"`,
        }
        pushHistory(record)
        return record
      }

      const prevController = activeControllers.get(id)
      if (prevController) prevController.abort()
      const controller = new AbortController()
      activeControllers.set(id, controller)

      try {
        await cmd.run((context ?? {}) as C, { signal: controller.signal })
        const record: CommandExecutionRecord = {
          id,
          timestamp: Date.now(),
          status: controller.signal.aborted ? 'cancelled' : 'completed',
        }
        pushHistory(record)
        return record
      } catch (err) {
        const record: CommandExecutionRecord = {
          id,
          timestamp: Date.now(),
          status: controller.signal.aborted ? 'cancelled' : 'failed',
          error: err instanceof Error ? err.message : String(err),
        }
        pushHistory(record)
        return record
      } finally {
        if (activeControllers.get(id) === controller) {
          activeControllers.delete(id)
        }
      }
    },

    cancel(id) {
      const controller = activeControllers.get(id)
      if (!controller) return false
      controller.abort()
      activeControllers.delete(id)
      return true
    },

    matchShortcut(event, context) {
      let bestCmd: CommandDefinition<C> | undefined
      let bestRank = -1
      let bestPriority = -Infinity
      for (const cmd of commands.values()) {
        if (!cmd.shortcut) continue
        if (!eventMatchesShortcut(event, cmd.shortcut)) continue
        if (!isEnabled(cmd, context)) continue
        const rank = getScopeRank(cmd, context)
        const priority = cmd.priority ?? 0
        if (rank > bestRank || (rank === bestRank && priority > bestPriority)) {
          bestCmd = cmd
          bestRank = rank
          bestPriority = priority
        }
      }
      return bestCmd
    },

    pushScope(scope) {
      if (!scope) return () => {}
      activeScopes = [...activeScopes, scope]
      notify()
      let disposed = false
      return () => {
        if (disposed) return
        disposed = true
        const idx = activeScopes.lastIndexOf(scope)
        if (idx !== -1) {
          activeScopes = [...activeScopes.slice(0, idx), ...activeScopes.slice(idx + 1)]
          notify()
        }
      }
    },

    popScope(scope) {
      const idx = activeScopes.lastIndexOf(scope)
      if (idx === -1) return false
      activeScopes = [...activeScopes.slice(0, idx), ...activeScopes.slice(idx + 1)]
      notify()
      return true
    },

    getActiveScopes() {
      return activeScopes
    },

    getHistory() {
      return history
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
