import {
  Component,
  createContext,
  createElement,
  useContext,
  type ComponentType,
  type ReactNode,
} from 'react'

export type PreviewPropsState = {
  componentName: string
  overrides: Record<string, unknown>
  hasOverrides: boolean
  /** Prop names declared by the primary props surface (used to filter what may be injected). */
  rootPropKeys?: string[]
  /** Allowed prop names per compound member (`Root`, `Group`, `Provider`). */
  memberPropKeys?: Record<string, string[]>
  /** Which compound member owns top-level `props` when known. */
  propTargetMember?: string | null
  /** Sync component-initiated controlled changes (e.g. Dialog Escape -> onOpenChange(false)) back to the panel. */
  onControlledChange?: (propName: string, value: string | number | boolean) => void
  /** Observe callback invocations for the event monitor. */
  onEvent?: (eventName: string, summary: string) => void
}

export const PreviewPropsContext = createContext<PreviewPropsState | null>(null)

function isEventLike(value: unknown): value is { target: { type?: string; checked?: boolean; value?: unknown } } {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'target' in value &&
      (value as { target?: unknown }).target &&
      typeof (value as { target?: unknown }).target === 'object',
  )
}

function extractControlledValue(
  propName: string,
  firstArg: unknown,
  currentOverride: unknown,
): string | number | boolean | undefined {
  if (isEventLike(firstArg)) {
    const target = firstArg.target
    if (propName === 'checked' || target.type === 'checkbox' || target.type === 'radio') {
      return Boolean(target.checked)
    }
    const raw = target.value
    if (typeof currentOverride === 'number' && typeof raw === 'string' && raw !== '') {
      const num = Number(raw)
      return Number.isFinite(num) ? num : undefined
    }
    if (typeof raw === 'string' || typeof raw === 'number') return raw
    return undefined
  }
  if (typeof firstArg === 'string' || typeof firstArg === 'number' || typeof firstArg === 'boolean') {
    return firstArg
  }
  if (firstArg === undefined && typeof currentOverride === 'boolean') {
    return !currentOverride
  }
  return undefined
}

function summarizeArg(value: unknown): string {
  if (isEventLike(value)) {
    const raw = value.target.value
    if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') return String(raw)
    return '[Event]'
  }
  if (value === null || value === undefined) return String(value)
  if (typeof value === 'string') return value.length > 60 ? `${value.slice(0, 60)}…` : value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return `Array(${value.length})`
  if (typeof value === 'function') return 'fn'
  return typeof value
}

function allowedKeysForMember(ctx: PreviewPropsState, memberName?: string): string[] | undefined {
  if (memberName === undefined) return ctx.rootPropKeys
  const specific = ctx.memberPropKeys?.[memberName]
  if (specific) return specific
  if (ctx.propTargetMember ? memberName === ctx.propTargetMember : true) {
    return ctx.rootPropKeys
  }
  return []
}

function pickOverrides(ctx: PreviewPropsState, memberName?: string): Record<string, unknown> {
  const allowed = allowedKeysForMember(ctx, memberName)
  if (!allowed) return ctx.overrides
  const allowedSet = new Set(allowed)
  const picked: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(ctx.overrides)) {
    if (allowedSet.has(key) && key !== 'children' && key !== 'ref' && key !== 'key') {
      picked[key] = value
    }
  }
  return picked
}

function wrapComponent<P extends Record<string, unknown>>(
  Comp: ComponentType<P>,
  exportName: string,
  memberName?: string,
): ComponentType<P> {
  const Wrapped = function WiiPreviewWrapped(props: P) {
    const ctx = useContext(PreviewPropsContext)
    if (!ctx || ctx.componentName !== exportName) {
      return createElement(Comp, props)
    }

    const activeOverrides = ctx.hasOverrides ? pickOverrides(ctx, memberName) : {}
    const merged: Record<string, unknown> = { ...props, ...activeOverrides }
    const memberAllowed = allowedKeysForMember(ctx, memberName) ?? []
    const memberAllowedSet = new Set(memberAllowed)

    if (ctx.hasOverrides && ctx.onControlledChange) {
      for (const [propName, currentVal] of Object.entries(activeOverrides)) {
        if (
          typeof currentVal !== 'string' &&
          typeof currentVal !== 'number' &&
          typeof currentVal !== 'boolean'
        ) {
          continue
        }
        const capName = propName.charAt(0).toUpperCase() + propName.slice(1)
        const primaryCb = `on${capName}Change`
        const candidates =
          propName === 'value'
            ? ['onValueChange', 'onChange']
            : propName === 'checked'
              ? ['onCheckedChange', 'onChange']
              : [primaryCb]

        for (const cbName of candidates) {
          const isPrimary = cbName !== 'onChange'
          const original = merged[cbName]
          if (typeof original !== 'function') {
            const canInject =
              isPrimary &&
              (memberAllowedSet.has(cbName) ||
                propName === 'open' ||
                propName === 'checked' ||
                propName === 'flipped' ||
                memberName === undefined)
            if (!canInject) continue
          }
          merged[cbName] = (...args: unknown[]) => {
            const next = extractControlledValue(propName, args[0], currentVal)
            if (next !== undefined) ctx.onControlledChange?.(propName, next)
            if (typeof original === 'function') {
              ;(original as (...a: unknown[]) => unknown)(...args)
            }
          }
        }
      }
    }

    if (ctx.onEvent) {
      for (const key of Object.keys(merged)) {
        if (!key.startsWith('on') || typeof merged[key] !== 'function') continue
        if (key === 'onMouseMove' || key === 'onPointerMove' || key === 'onScroll') continue
        const handler = merged[key] as (...args: unknown[]) => unknown
        merged[key] = (...args: unknown[]) => {
          ctx.onEvent?.(key, args.map(summarizeArg).join(', '))
          return handler(...args)
        }
      }
    }

    return createElement(Comp, merged as P)
  }
  Wrapped.displayName = memberName ? `Preview(${exportName}.${memberName})` : `Preview(${exportName})`
  return Wrapped
}

function isRenderableComponent(value: unknown): boolean {
  if (typeof value === 'function') {
    const fn = value as { prototype?: unknown }
    if (fn.prototype instanceof Error) return false
    return true
  }
  if (typeof value === 'object' && value !== null) {
    const obj = value as { render?: unknown; $$typeof?: symbol }
    return typeof obj.render === 'function' || typeof obj.$$typeof === 'symbol'
  }
  return false
}

/**
 * Playground-only bridge injected into `demos-*.tsx` real `@wii/ui` imports via AST Vite plugin.
 * Outside PreviewPropsContext (or for non-matching component names) it is a transparent pass-through.
 */
export function __wrapPreview<T>(value: T, exportName: string, targetMember?: string | null): T {
  if (!/^[A-Z]/.test(exportName) || exportName.endsWith('Error')) {
    return value
  }
  if (isRenderableComponent(value)) {
    return wrapComponent(value as unknown as ComponentType<Record<string, unknown>>, exportName) as unknown as T
  }
  if (typeof value === 'object' && value !== null) {
    // Only wrap structural entry points (plus the manifest's primary target member) so
    // child.type identity checks (e.g. SplitPanel.Pane) stay intact.
    const record = value as Record<string, unknown>
    const next: Record<string, unknown> = { ...record }
    const members = Array.from(new Set(['Root', 'Group', 'Provider', ...(targetMember ? [targetMember] : [])]))
    for (const memberName of members) {
      if (isRenderableComponent(record[memberName])) {
        next[memberName] = wrapComponent(
          record[memberName] as unknown as ComponentType<Record<string, unknown>>,
          exportName,
          memberName,
        )
      }
    }
    return next as unknown as T
  }
  return value
}

export type EditablePropKind =
  | { kind: 'boolean' }
  | { kind: 'enum'; options: Array<string | number> }
  | { kind: 'number' }
  | { kind: 'string' }
  | null

const NON_EDITABLE_NAMES = new Set(['ref', 'key', 'children', '...props', 'style', 'dangerouslySetInnerHTML'])
const TEXT_NODE_PROPS = new Set(['title', 'label', 'description', 'caption', 'emptyText'])

export function parseEditableProp(
  name: string,
  rawType: string,
  enumOptions?: Array<string | number>,
): EditablePropKind {
  if (NON_EDITABLE_NAMES.has(name) || name.startsWith('on')) return null

  if (enumOptions && enumOptions.length >= 2 && enumOptions.length <= 20) {
    if (enumOptions.every(option => typeof option === 'string' || (typeof option === 'number' && Number.isFinite(option)))) {
      return { kind: 'enum', options: enumOptions }
    }
  }

  const cleaned = rawType.replace(/\s*\|\s*undefined/g, '').replace(/\s*\|\s*null/g, '').trim()

  if (cleaned === 'boolean' || cleaned === 'true | false' || cleaned === 'false | true') {
    return { kind: 'boolean' }
  }
  if (cleaned === 'number') return { kind: 'number' }
  if (cleaned === 'string') return { kind: 'string' }
  if (cleaned.includes('ReactNode') && TEXT_NODE_PROPS.has(name)) return { kind: 'string' }

  // String literal unions like: "click" | "hover" or 'sm' | 'md' | 'lg'
  const parts = cleaned.split('|').map(p => p.trim()).filter(Boolean)
  if (
    parts.length >= 2 &&
    parts.length <= 20 &&
    parts.every(p => /^["'][^"']+["']$/.test(p))
  ) {
    return {
      kind: 'enum',
      options: parts.map(p => p.slice(1, -1)),
    }
  }

  if (parts.length >= 2 && parts.length <= 8 && parts.every(p => /^\d+$/.test(p))) {
    return { kind: 'number' }
  }

  return null
}

type ErrorBoundaryProps = {
  resetKey: string
  onReset: () => void
  children: ReactNode
}

type ErrorBoundaryState = {
  error: Error | null
}

export class PreviewErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="browser-demo-fallback" role="alert">
          <p>当前参数组合导致预览渲染异常：{this.state.error.message}</p>
          <button
            type="button"
            className="wii-btn"
            onClick={() => {
              this.setState({ error: null })
              this.props.onReset()
            }}
          >
            重置参数
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
