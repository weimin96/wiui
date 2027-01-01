import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import { readVersionedLayout, writeVersionedLayout } from '@weimin96/wiui-interaction'
import { cn } from './cn.js'
import { useText } from './locale.js'

type SidebarContextValue = {
  collapsed: boolean
  toggle: () => void
}

const SidebarContext = createContext<SidebarContextValue | null>(null)

function useSidebarContext(name: string) {
  const ctx = useContext(SidebarContext)
  if (!ctx) throw new Error(`${name} must be used inside Sidebar.Root`)
  return ctx
}

function validateBool(raw: unknown): boolean | null {
  return typeof raw === 'boolean' ? raw : null
}

export type SidebarRootProps = ComponentPropsWithRef<'aside'> & {
  defaultCollapsed?: boolean
  storageKey?: string
  'aria-label'?: string
  children: ReactNode
}

function SidebarRoot({
  defaultCollapsed = false,
  storageKey,
  'aria-label': ariaLabel,
  className,
  children,
  ...props
}: SidebarRootProps) {
  const text = useText()
  const resolvedAriaLabel = ariaLabel ?? text('sideNavigation')
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const saved = readVersionedLayout<boolean>(storageKey, 1, validateBool)
    return saved ?? defaultCollapsed
  })

  const toggle = useCallback(() => {
    setCollapsed(prev => {
      const next = !prev
      writeVersionedLayout(storageKey, 1, next)
      return next
    })
  }, [storageKey])

  return (
    <SidebarContext.Provider value={{ collapsed, toggle }}>
      <aside
        {...props}
        aria-label={resolvedAriaLabel}
        data-wii-sidebar=""
        data-collapsed={collapsed ? '' : undefined}
        className={cn('wii-sidebar', className)}
      >
        {children}
      </aside>
    </SidebarContext.Provider>
  )
}

function SidebarHeader({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} className={cn('wii-sidebar-header', className)} />
}

function SidebarNav({ className, ...props }: ComponentPropsWithRef<'nav'>) {
  return <nav {...props} className={cn('wii-sidebar-nav', className)} />
}

export type SidebarItemProps = ComponentPropsWithRef<'button'> & {
  active?: boolean
}

function SidebarItem({ active = false, className, ...props }: SidebarItemProps) {
  return (
    <button
      {...props}
      type="button"
      aria-current={active ? 'page' : undefined}
      data-active={active ? '' : undefined}
      className={cn('wii-sidebar-item', className)}
    />
  )
}

function SidebarToggle({ className, ...props }: ComponentPropsWithRef<'button'>) {
  const text = useText()
  const { collapsed, toggle } = useSidebarContext('Sidebar.Toggle')
  return (
    <button
      {...props}
      type="button"
      aria-expanded={!collapsed}
      className={cn('wii-button', className)}
      data-variant="ghost"
      data-size="xs"
      onClick={toggle}
    >
      {collapsed ? text('expandNav') : text('collapseNav')}
    </button>
  )
}

export const Sidebar = {
  Root: SidebarRoot,
  Header: SidebarHeader,
  Nav: SidebarNav,
  Item: SidebarItem,
  Toggle: SidebarToggle,
}
