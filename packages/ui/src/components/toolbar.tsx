import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './button.js'
import { IconButton, type IconButtonProps } from './icon-button.js'
import { assignRef, cn } from './cn.js'
import { DropdownMenu } from './dropdown-menu.js'
import { useLocale, useText } from './locale.js'

export type ToolbarRootProps = ComponentPropsWithRef<'div'> & {
  'aria-label': string
  /** Size shared by Toolbar.Button and Toolbar.IconButton unless overridden. */
  size?: ButtonSize
  /** Plain toolbars compose inside existing panels without a second surface. */
  variant?: 'framed' | 'plain'
}

const ToolbarSizeContext = createContext<ButtonSize>('sm')
const actionSelector = 'button:not([role]), [role="button"]'

function toolbarActions(root: HTMLDivElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(actionSelector)).filter(el => {
    const isolated = el.closest('[data-toolbar-navigation="native"], [role="menu"], [role="listbox"], [role="tablist"], [role="radiogroup"], [role="combobox"]')
    return el.closest('[data-wii-toolbar]') === root && (!isolated || !root.contains(isolated))
  })
}

function isAvailable(el: HTMLElement): boolean {
  if (el.matches(':disabled, [aria-disabled="true"], [data-disabled]') ||
      el.closest('[hidden], [inert], [aria-hidden="true"]')) return false
  // Hidden CSS ancestors are not keyboard targets; don't rely on layout size
  // (a zero-size element may still be accessible, and SSR has no layout).
  const view = el.ownerDocument.defaultView
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const style = view?.getComputedStyle(node)
    if (style?.display === 'none' || style?.visibility === 'hidden' || style?.visibility === 'collapse') return false
  }
  return true
}

function ToolbarRoot({ className, onKeyDown, onFocusCapture, onBlurCapture, ref, size = 'sm', variant = 'framed', ...props }: ToolbarRootProps) {
  const { dir } = useLocale()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const active = useRef<HTMLElement | null>(null)
  const ownsFocus = useRef(false)
  // Save each participant's original tabindex and restore it if that element
  // leaves the action group. A native slot is always outside this system.
  const original = useRef(new Map<HTMLElement, string | null>())

  const eligible = useCallback((): HTMLElement[] => {
    const root = rootRef.current
    if (!root) return []
    const actions = toolbarActions(root)
    const actionSet = new Set(actions)
    for (const [el, value] of original.current) {
      if (!actionSet.has(el)) {
        if (value === null) el.removeAttribute('tabindex')
        else el.setAttribute('tabindex', value)
        original.current.delete(el)
      }
    }
    for (const el of actions) {
      if (!original.current.has(el)) original.current.set(el, el.getAttribute('tabindex'))
    }
    return actions.filter(el => original.current.get(el) !== '-1' && isAvailable(el))
  }, [])

  const setActive = useCallback((next: HTMLElement | null) => {
    active.current = next
    for (const [el, before] of original.current) {
      if (before === '-1') continue
      const value = el === next ? 0 : -1
      if (el.tabIndex !== value) el.setAttribute('tabindex', String(value))
    }
  }, [])

  const synchronize = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const previous = active.current
    const items = eligible()
    const focused = root.ownerDocument.activeElement
    if (focused && items.includes(focused as HTMLElement)) {
      setActive(focused as HTMLElement)
      return
    }
    if (previous && items.includes(previous)) {
      setActive(previous)
      return
    }
    const next = (previous && ownsFocus.current ? items.find(el => el.hasAttribute('data-wii-toolbar-more')) : undefined) ?? items[0] ?? null
    setActive(next)
    if (previous && ownsFocus.current && next &&
        (!focused || focused === root.ownerDocument.body || focused === previous)) {
      next.focus()
    }
  }, [eligible, setActive])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    synchronize()
    const managed = original.current
    const Observer = root.ownerDocument.defaultView?.MutationObserver
    const observer = Observer ? new Observer(synchronize) : null
    observer?.observe(root, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'data-disabled', 'hidden', 'inert', 'aria-hidden', 'style', 'class', 'data-toolbar-navigation'],
    })
    return () => {
      observer?.disconnect()
      for (const [el, value] of managed) {
        if (value === null) el.removeAttribute('tabindex')
        else el.setAttribute('tabindex', value)
      }
      managed.clear()
      active.current = null
      ownsFocus.current = false
    }
  }, [synchronize])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const root = rootRef.current
    if (!root) return
    const items = eligible()
    const idx = items.indexOf(root.ownerDocument.activeElement as HTMLElement)
    // Never intercept native text editing, selection, switch or popup keys.
    if (idx === -1 || event.target !== items[idx]) return
    const rootDirection = root.ownerDocument.defaultView?.getComputedStyle(root).direction || dir
    const vertical = root.getAttribute('aria-orientation') === 'vertical'
    const nextKey = vertical ? 'ArrowDown' : rootDirection === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = vertical ? 'ArrowUp' : rootDirection === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    let next: HTMLElement | undefined
    if (event.key === nextKey) next = items[(idx + 1) % items.length]
    else if (event.key === prevKey) next = items[(idx - 1 + items.length) % items.length]
    else if (event.key === 'Home') next = items[0]
    else if (event.key === 'End') next = items[items.length - 1]
    if (next) {
      event.preventDefault()
      setActive(next)
      next.focus()
    }
  }

  return (
    <ToolbarSizeContext.Provider value={size}>
      <div
        {...props}
        ref={node => { rootRef.current = node; assignRef(ref, node) }}
        role="toolbar"
        aria-orientation={props['aria-orientation'] ?? 'horizontal'}
        data-wii-toolbar=""
        data-size={size}
        data-variant={variant}
        className={cn('wii-toolbar', className)}
        onKeyDown={handleKeyDown}
        onFocusCapture={event => {
          onFocusCapture?.(event)
          const el = event.target as HTMLElement
          if (eligible().includes(el)) {
            ownsFocus.current = true
            setActive(el)
          } else {
            const popup = active.current?.getAttribute('aria-controls')
            ownsFocus.current = !!popup && !!el.ownerDocument.getElementById(popup)?.contains(el)
          }
        }}
        onBlurCapture={event => {
          onBlurCapture?.(event)
          if (event.relatedTarget) {
            ownsFocus.current = false
          } else {
            const el = event.target as HTMLElement
            // A focused action that is removed or disabled by a commit may
            // lose focus before MutationObserver runs. Restore only then.
            queueMicrotask(() => {
              if (active.current === el && el.isConnected && isAvailable(el)) ownsFocus.current = false
            })
          }
        }}
      />
    </ToolbarSizeContext.Provider>
  )
}

function ToolbarButton({ className, size, ...props }: ButtonProps) {
  const inherited = useContext(ToolbarSizeContext)
  return <Button {...props} size={size ?? inherited} className={cn('wii-toolbar-btn', className)} />
}

function ToolbarIconButton({ size, ...props }: IconButtonProps) {
  const inherited = useContext(ToolbarSizeContext)
  return <IconButton {...props} size={size ?? inherited} />
}

export type ToolbarGroupProps = ComponentPropsWithRef<'div'> & {
  align?: 'start' | 'end'
  /** Native groups keep ordinary Tab and keyboard behavior (search/filter/switch). */
  navigation?: 'actions' | 'native'
}

function ToolbarGroup({ className, align = 'start', navigation = 'actions', ...props }: ToolbarGroupProps) {
  return <div {...props} role="group" data-align={align} data-toolbar-navigation={navigation} className={cn('wii-toolbar-group', className)} />
}

function ToolbarSpacer({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} aria-hidden="true" className={cn('wii-toolbar-spacer', className)} />
}

function ToolbarSeparator({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} role="separator" aria-orientation="vertical" className={cn('wii-toolbar-sep', className)} />
}

export type AdaptiveToolbarAction = {
  id: string
  label: string
  icon?: ReactNode
  priority?: 'primary' | 'secondary'
  variant?: ButtonVariant
  disabled?: boolean
  loading?: boolean
  danger?: boolean
  onSelect: () => void
}

export type AdaptiveToolbarProps = {
  'aria-label': string
  actions: AdaptiveToolbarAction[]
  itemEstimatedWidth?: number
  moreLabel?: string
  className?: string
  size?: ButtonSize
  variant?: ToolbarRootProps['variant']
}

type AdaptiveLayout = {
  width: number
  widths: Record<string, number>
  moreWidth: number
  inset: number
  gap: number
}

const ADAPTIVE_GAP = 6
const ADAPTIVE_PADDING = 12
const DEFAULT_MORE_WIDTH = 78
const DEFAULT_ACTION_WIDTH = 88

function computeAdaptiveLayout(
  actions: AdaptiveToolbarAction[],
  layout: AdaptiveLayout,
  fallbackWidth: number,
): { visible: AdaptiveToolbarAction[]; overflow: AdaptiveToolbarAction[] } {
  if (actions.length === 0) return { visible: [], overflow: [] }
  const widthOf = (action: AdaptiveToolbarAction) =>
    layout.widths[action.id] || fallbackWidth || DEFAULT_ACTION_WIDTH
  const total = actions.reduce((sum, action, idx) => sum + widthOf(action) + (idx > 0 ? layout.gap : 0), 0)
  const available = Math.max(0, layout.width - layout.inset)
  if (total <= available) return { visible: actions, overflow: [] }

  const moreWidth = layout.moreWidth || DEFAULT_MORE_WIDTH
  const budget = Math.max(0, available - moreWidth - layout.gap)
  const kept = new Set<string>()
  let used = 0

  const tryKeep = (action: AdaptiveToolbarAction) => {
    if (kept.has(action.id)) return
    const extra = widthOf(action) + (kept.size > 0 ? layout.gap : 0)
    if (used + extra <= budget) {
      kept.add(action.id)
      used += extra
    }
  }

  const primaries = actions.filter(action => action.priority === 'primary')
  const secondaries = actions.filter(action => action.priority !== 'primary')
  if (primaries.length > 0) {
    tryKeep(primaries[0]!)
    for (const action of primaries.slice(1)) tryKeep(action)
  }
  for (const action of secondaries) tryKeep(action)
  // With no room for an action and More, keep every action reachable via More.

  return {
    visible: actions.filter(action => kept.has(action.id)),
    overflow: actions.filter(action => !kept.has(action.id)),
  }
}

function AdaptiveActionBar({
  'aria-label': ariaLabel,
  actions,
  itemEstimatedWidth = 88,
  moreLabel,
  className,
  size = 'sm',
  variant = 'framed',
}: AdaptiveToolbarProps) {
  const text = useText()
  const resolvedMoreLabel = moreLabel ?? text('more')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const measureRef = useRef<HTMLDivElement | null>(null)
  const [layout, setLayout] = useState<AdaptiveLayout>({
    width: 800,
    widths: {},
    moreWidth: DEFAULT_MORE_WIDTH,
    inset: ADAPTIVE_PADDING,
    gap: ADAPTIVE_GAP,
  })
  const actionsKey = actions.map(action => `${action.id}:${action.label}:${action.icon ? 'i' : ''}`).join('|')

  useEffect(() => {
    const wrap = containerRef.current
    const measureHost = measureRef.current
    if (!wrap) return
    const measure = () => {
      const width = wrap.getBoundingClientRect().width
      const toolbar = wrap.querySelector<HTMLElement>('[data-wii-toolbar]')
      const styles = toolbar ? toolbar.ownerDocument.defaultView?.getComputedStyle(toolbar) : null
      const inset = styles ? [styles.paddingInlineStart, styles.paddingInlineEnd, styles.borderInlineStartWidth, styles.borderInlineEndWidth]
        .reduce((total, value) => total + (parseFloat(value) || 0), 0) : ADAPTIVE_PADDING
      const gap = styles?.columnGap && Number.isFinite(parseFloat(styles.columnGap)) ? parseFloat(styles.columnGap) : ADAPTIVE_GAP
      const widths: Record<string, number> = {}
      if (measureHost) {
        for (const node of Array.from(measureHost.querySelectorAll<HTMLElement>('[data-measure-id]'))) {
          const id = node.dataset.measureId
          if (id) widths[id] = node.getBoundingClientRect().width
        }
      }
      const moreNode = measureHost?.querySelector<HTMLElement>('[data-measure-more]')
      const moreWidth = moreNode?.getBoundingClientRect().width || 0
      setLayout(prev => {
        const nextWidth = width > 0 && Math.abs(width - prev.width) >= 0.5 ? width : prev.width
        let changed = nextWidth !== prev.width
        const nextWidths = { ...prev.widths }
        for (const action of actions) {
          const measured = widths[action.id]
          if (measured && measured > 0 && Math.abs(measured - (nextWidths[action.id] ?? 0)) >= 0.5) {
            nextWidths[action.id] = measured
            changed = true
          }
        }
        const nextMore = moreWidth > 0 ? moreWidth : prev.moreWidth
        if (Math.abs(nextMore - prev.moreWidth) >= 0.5) changed = true
        const nextInset = styles?.paddingInlineStart ? inset : prev.inset
        if (!changed && nextInset === prev.inset && gap === prev.gap) return prev
        return { width: nextWidth, widths: nextWidths, moreWidth: nextMore, inset: nextInset, gap }
      })
    }
    const raf = requestAnimationFrame(measure)
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(wrap)
      if (measureHost) observer.observe(measureHost)
    }
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
    // actionsKey captures label/icon changes that alter measured widths without resizing the wrapper.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionsKey, itemEstimatedWidth, resolvedMoreLabel, size, variant])

  const { visible, overflow } = useMemo(() => {
    return computeAdaptiveLayout(actions, layout, itemEstimatedWidth)
  }, [actions, layout, itemEstimatedWidth])

  return (
    <div ref={containerRef} className={cn('wii-adaptive-toolbar-wrap', className)}>
      <div ref={measureRef} className="wii-adaptive-measure" aria-hidden="true" inert>
        {actions.map(action => (
          <Button key={action.id} size={size} data-measure-id={action.id} tabIndex={-1}
            leftIcon={action.icon ? <span className="wii-adaptive-measure-icon" /> : undefined}>
            {action.label}
          </Button>
        ))}
        <Button size={size} data-measure-more="" tabIndex={-1}>
          {resolvedMoreLabel}
          <span className="wii-adaptive-count">{actions.length}</span>
        </Button>
      </div>
      <ToolbarRoot aria-label={ariaLabel} size={size} variant={variant} className="wii-adaptive-toolbar">
        {visible.map(action => (
          <ToolbarButton
            key={action.id}
            variant={action.variant ?? (action.danger ? 'danger' : action.priority === 'primary' ? 'primary' : 'outline')}
            disabled={action.disabled}
            loading={action.loading}
            onClick={action.onSelect}
            leftIcon={action.icon}
          >
            {action.label}
          </ToolbarButton>
        ))}
        {overflow.length > 0 && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <ToolbarButton variant="outline" aria-label={resolvedMoreLabel} data-wii-toolbar-more="" className="wii-adaptive-more">
                <span className="wii-adaptive-more-label" aria-hidden="true">{resolvedMoreLabel}</span>
                <span className="wii-adaptive-count" aria-hidden="true">
                  {overflow.length}
                </span>
              </ToolbarButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content>
              {overflow.map(action => (
                <DropdownMenu.Item
                  key={action.id}
                  disabled={action.disabled || action.loading}
                  danger={action.danger}
                  onSelect={action.onSelect}
                >
                  {action.label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        )}
      </ToolbarRoot>
    </div>
  )
}

export { AdaptiveActionBar }

export const Toolbar = {
  Root: ToolbarRoot,
  Button: ToolbarButton,
  IconButton: ToolbarIconButton,
  Group: ToolbarGroup,
  Spacer: ToolbarSpacer,
  Separator: ToolbarSeparator,
  Adaptive: AdaptiveActionBar,
}
