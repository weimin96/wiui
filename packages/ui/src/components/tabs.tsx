import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'
import { useLocale } from './locale.js'

type TabsContextValue = {
  value: string
  baseId: string
  orientation: 'horizontal' | 'vertical'
  activationMode: 'automatic' | 'manual'
  setValue: (next: string) => void
  listRef: React.RefObject<HTMLDivElement | null>
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabsContext(name: string) {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error(`${name} must be used inside Tabs.Root`)
  return ctx
}

export type TabsRootProps = ComponentPropsWithRef<'div'> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: 'horizontal' | 'vertical'
  activationMode?: 'automatic' | 'manual'
  children: ReactNode
}

function TabsRoot({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  orientation = 'horizontal',
  activationMode = 'automatic',
  className,
  children,
  ...props
}: TabsRootProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolledValue
  const baseId = useId()
  const listRef = useRef<HTMLDivElement | null>(null)

  const setValue = useCallback(
    (next: string) => {
      if (next === value) return
      if (!isControlled) setUncontrolledValue(next)
      onValueChange?.(next)
    },
    [value, isControlled, onValueChange],
  )

  return (
    <TabsContext.Provider value={{ value, baseId, orientation, activationMode, setValue, listRef }}>
      <div
        {...props}
        data-wii-tabs=""
        data-orientation={orientation}
        className={cn('wii-tabs', className)}
      >
        {children}
      </div>
    </TabsContext.Provider>
  )
}

type IndicatorRect = {
  left: number
  top: number
  width: number
  height: number
  ready: boolean
}

function TabsList({
  className,
  children,
  indicatorMotion = 'spring',
  ...props
}: ComponentPropsWithRef<'div'> & {
  /** Indicator travel easing: spring overshoots slightly, smooth uses the standard curve. */
  indicatorMotion?: 'spring' | 'smooth'
}) {
  const { value, orientation, listRef } = useTabsContext('Tabs.List')
  const [indicator, setIndicator] = useState<IndicatorRect | null>(null)
  const readyRef = useRef(false)

  useLayoutEffect(() => {
    const listEl = listRef.current
    if (!listEl) return
    let alive = true
    let raf = 0

    const measure = () => {
      if (!alive) return
      const active = listEl.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      if (!active) {
        readyRef.current = false
        setIndicator(null)
        return
      }
      const listRect = listEl.getBoundingClientRect()
      const activeRect = active.getBoundingClientRect()
      if (activeRect.width <= 0 && activeRect.height <= 0) {
        readyRef.current = false
        setIndicator(null)
        return
      }
      const next: IndicatorRect = {
        left: Number((activeRect.left - listRect.left + listEl.scrollLeft).toFixed(2)),
        top: Number((activeRect.top - listRect.top + listEl.scrollTop).toFixed(2)),
        width: Number(activeRect.width.toFixed(2)),
        height: Number(activeRect.height.toFixed(2)),
        ready: readyRef.current,
      }
      setIndicator(prev => {
        if (
          prev &&
          prev.left === next.left &&
          prev.top === next.top &&
          prev.width === next.width &&
          prev.height === next.height &&
          prev.ready === next.ready
        ) {
          return prev
        }
        return next
      })
      if (!readyRef.current) {
        readyRef.current = true
        // Defer enabling transitions until the indicator has been placed once,
        // so first paint never slides in from the origin.
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(() => {
          if (!alive) return
          setIndicator(prev => (prev ? { ...prev, ready: true } : prev))
        })
      }
    }

    const scheduleMeasure = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }

    measure()

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasure)
      resizeObserver.observe(listEl)
      for (const tab of Array.from(listEl.querySelectorAll<HTMLElement>('[role="tab"]'))) {
        resizeObserver.observe(tab)
      }
    }

    let mutationObserver: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(records => {
        const relevant = records.some(record => {
          if (record.type === 'attributes') {
            return !(record.target as Element).hasAttribute?.('data-wii-tabs-indicator')
          }
          if (record.type === 'childList') {
            const touched = [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)]
            return touched.some(node => !(node instanceof Element && node.hasAttribute('data-wii-tabs-indicator')))
          }
          return true
        })
        if (relevant) {
          // Tabs added/removed later also need size observation.
          if (resizeObserver) {
            for (const tab of Array.from(listEl.querySelectorAll<HTMLElement>('[role="tab"]'))) {
              resizeObserver.observe(tab)
            }
          }
          scheduleMeasure()
        }
      })
      mutationObserver.observe(listEl, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['aria-selected', 'class', 'style', 'disabled', 'hidden'],
      })
    }

    const onFontsReady = () => {
      if (document.fonts?.ready) void document.fonts.ready.then(scheduleMeasure)
    }
    onFontsReady()
    window.addEventListener('resize', scheduleMeasure)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      resizeObserver?.disconnect()
      mutationObserver?.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [value, orientation, listRef])

  return (
    <div
      {...props}
      ref={listRef}
      role="tablist"
      aria-orientation={orientation}
      data-wii-tabs-list=""
      data-indicator-motion={indicatorMotion}
      className={cn('wii-tabs-list', className)}
    >
      {children}
      {indicator && (
        <span
          aria-hidden="true"
          data-wii-tabs-indicator=""
          data-ready={indicator.ready ? 'true' : 'false'}
          data-orientation={orientation}
          className="wii-tabs-indicator"
          style={
            orientation === 'horizontal'
              ? {
                  transform: `translate3d(${indicator.left}px, 0, 0)`,
                  width: `${indicator.width}px`,
                }
              : {
                  transform: `translate3d(0, ${indicator.top}px, 0)`,
                  height: `${indicator.height}px`,
                }
          }
        />
      )}
    </div>
  )
}

export type TabsTriggerProps = ComponentPropsWithRef<'button'> & {
  value: string
}

function TabsTrigger({ value: tabValue, disabled = false, className, onKeyDown, onClick, ...props }: TabsTriggerProps) {
  const { dir } = useLocale()
  const { value, baseId, orientation, activationMode, setValue, listRef } =
    useTabsContext('Tabs.Trigger')
  const selected = value === tabValue
  const tabId = `${baseId}-tab-${tabValue}`
  const panelId = `${baseId}-panel-${tabValue}`

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return

    const rtlHorizontal = orientation === 'horizontal' && dir === 'rtl'
    const prevKey = orientation === 'vertical' ? 'ArrowUp' : rtlHorizontal ? 'ArrowRight' : 'ArrowLeft'
    const nextKey = orientation === 'vertical' ? 'ArrowDown' : rtlHorizontal ? 'ArrowLeft' : 'ArrowRight'

    const tabs = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])') ?? [],
    )
    const idx = tabs.indexOf(event.currentTarget)
    if (idx === -1 || tabs.length === 0) return

    let target: HTMLButtonElement | undefined
    if (event.key === nextKey) {
      target = tabs[(idx + 1) % tabs.length]
    } else if (event.key === prevKey) {
      target = tabs[(idx - 1 + tabs.length) % tabs.length]
    } else if (event.key === 'Home') {
      target = tabs[0]
    } else if (event.key === 'End') {
      target = tabs[tabs.length - 1]
    } else if (activationMode === 'manual' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      setValue(tabValue)
      return
    }

    if (target) {
      event.preventDefault()
      target.focus()
      const nextVal = target.getAttribute('data-tab-value')
      if (activationMode === 'automatic' && nextVal) {
        setValue(nextVal)
      }
    }
  }

  return (
    <button
      {...props}
      id={tabId}
      type="button"
      role="tab"
      disabled={disabled}
      aria-selected={selected}
      aria-controls={panelId}
      tabIndex={selected ? 0 : -1}
      data-wii-tabs-trigger=""
      data-tab-value={tabValue}
      data-state={selected ? 'active' : 'inactive'}
      className={cn('wii-tabs-trigger', className)}
      onClick={e => {
        onClick?.(e)
        if (!e.defaultPrevented && !disabled) setValue(tabValue)
      }}
      onKeyDown={handleKeyDown}
    />
  )
}

export type TabsContentProps = ComponentPropsWithRef<'div'> & {
  value: string
  /** Keep inactive panels mounted while excluding them from layout, focus and accessibility. */
  forceMount?: boolean
}

function TabsContent({ value: panelValue, forceMount = false, className, ...props }: TabsContentProps) {
  const { value, baseId } = useTabsContext('Tabs.Content')
  const active = value === panelValue
  if (!active && !forceMount) return null
  return (
    <div
      {...props}
      id={`${baseId}-panel-${panelValue}`}
      role="tabpanel"
      aria-labelledby={`${baseId}-tab-${panelValue}`}
      hidden={!active ? true : props.hidden}
      inert={!active ? true : props.inert}
      aria-hidden={!active ? true : props['aria-hidden']}
      tabIndex={active ? 0 : -1}
      data-wii-tabs-content=""
      data-state={active ? 'active' : 'inactive'}
      className={cn('wii-tabs-content', className)}
    />
  )
}

export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
}
