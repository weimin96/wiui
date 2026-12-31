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
}

export const PreviewPropsContext = createContext<PreviewPropsState | null>(null)

function wrapComponent<P extends Record<string, unknown>>(
  Comp: ComponentType<P>,
  exportName: string,
): ComponentType<P> {
  const Wrapped = function WiiPreviewWrapped(props: P) {
    const ctx = useContext(PreviewPropsContext)
    if (ctx && ctx.componentName === exportName && ctx.hasOverrides) {
      return createElement(Comp, { ...props, ...ctx.overrides } as P)
    }
    return createElement(Comp, props)
  }
  Wrapped.displayName = `Preview(${exportName})`
  return Wrapped
}

/**
 * Playground-only bridge injected into `demos-*.tsx` imports via Vite plugin.
 * Outside PreviewPropsContext it is a transparent pass-through; inside it merges
 * live user prop overrides for the currently inspected component.
 */
export function __wrapPreview<T>(value: T, exportName: string): T {
  if (!/^[A-Z]/.test(exportName) || exportName.endsWith('Error')) {
    return value
  }
  if (typeof value === 'function') {
    if (value.prototype instanceof Error) return value
    return wrapComponent(value as unknown as ComponentType<Record<string, unknown>>, exportName) as unknown as T
  }
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>
    if (typeof record.Root === 'function') {
      return {
        ...record,
        Root: wrapComponent(record.Root as ComponentType<Record<string, unknown>>, exportName),
      } as unknown as T
    }
    if (typeof record.Provider === 'function') {
      return {
        ...record,
        Provider: wrapComponent(record.Provider as ComponentType<Record<string, unknown>>, exportName),
      } as unknown as T
    }
  }
  return value
}

export type EditablePropKind =
  | { kind: 'boolean' }
  | { kind: 'enum'; options: string[] }
  | { kind: 'number' }
  | { kind: 'string' }
  | null

const NON_EDITABLE_NAMES = new Set(['ref', 'key', 'children', '...props', 'style'])

export function parseEditableProp(name: string, rawType: string): EditablePropKind {
  if (NON_EDITABLE_NAMES.has(name) || name.startsWith('on')) return null
  const cleaned = rawType.replace(/\s*\|\s*undefined/g, '').trim()

  if (cleaned === 'boolean') return { kind: 'boolean' }
  if (cleaned === 'number') return { kind: 'number' }
  if (cleaned === 'string') return { kind: 'string' }

  // String literal unions like: "click" | "hover" or 'sm' | 'md' | 'lg'
  const parts = cleaned.split('|').map(p => p.trim()).filter(Boolean)
  if (
    parts.length >= 2 &&
    parts.length <= 12 &&
    parts.every(p => /^["'][^"']+["']$/.test(p))
  ) {
    return {
      kind: 'enum',
      options: parts.map(p => p.slice(1, -1)),
    }
  }

  // Number literal unions like: 1 | 2 | 3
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
