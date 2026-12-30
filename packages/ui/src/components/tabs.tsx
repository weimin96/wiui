import {
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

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

function TabsList({ className, ...props }: ComponentPropsWithRef<'div'>) {
  const { orientation, listRef } = useTabsContext('Tabs.List')
  return (
    <div
      {...props}
      ref={listRef}
      role="tablist"
      aria-orientation={orientation}
      data-wii-tabs-list=""
      className={cn('wii-tabs-list', className)}
    />
  )
}

export type TabsTriggerProps = ComponentPropsWithRef<'button'> & {
  value: string
}

function TabsTrigger({ value: tabValue, disabled = false, className, onKeyDown, onClick, ...props }: TabsTriggerProps) {
  const { value, baseId, orientation, activationMode, setValue, listRef } =
    useTabsContext('Tabs.Trigger')
  const selected = value === tabValue
  const tabId = `${baseId}-tab-${tabValue}`
  const panelId = `${baseId}-panel-${tabValue}`

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return

    const prevKey = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
    const nextKey = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown'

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
}

function TabsContent({ value: panelValue, className, ...props }: TabsContentProps) {
  const { value, baseId } = useTabsContext('Tabs.Content')
  const active = value === panelValue
  if (!active) return null
  return (
    <div
      {...props}
      id={`${baseId}-panel-${panelValue}`}
      role="tabpanel"
      aria-labelledby={`${baseId}-tab-${panelValue}`}
      tabIndex={0}
      data-wii-tabs-content=""
      data-state="active"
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
