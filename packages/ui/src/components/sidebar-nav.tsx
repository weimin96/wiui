import { useState, type ReactNode } from 'react'
import { Button } from './button.js'
import { IconButton } from './icon-button.js'
import { cn } from './cn.js'
import { Badge } from './display.js'
import { useText } from './locale.js'

export type SidebarNavItem = {
  id: string
  label: string
  icon?: ReactNode
  badge?: ReactNode
  active?: boolean
  href?: string
  disabled?: boolean
  onSelect?: () => void
}

export type SidebarNavGroup = {
  id: string
  label?: string
  items: SidebarNavItem[]
}

export type SidebarNavAction = {
  label: string
  icon?: ReactNode
  onClick?: () => void
  disabled?: boolean
}

export type SidebarNavProps = {
  title?: string
  brandIcon?: ReactNode
  action?: SidebarNavAction
  groups: SidebarNavGroup[]
  footer?: ReactNode
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  collapsible?: boolean
  className?: string
  'aria-label'?: string
}

function PanelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2.8" y="3.5" width="14.4" height="13" rx="3.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.6 3.8v12.4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

export function SidebarNav({
  title = 'Wii UI',
  brandIcon,
  action,
  groups,
  footer,
  collapsed: controlledCollapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsible = true,
  className,
  'aria-label': ariaLabel,
}: SidebarNavProps) {
  const text = useText()
  const resolvedAriaLabel = ariaLabel ?? text('sidebarNavLabel')
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed)
  const collapsed = controlledCollapsed !== undefined ? controlledCollapsed : innerCollapsed

  const setCollapsed = (next: boolean) => {
    if (controlledCollapsed === undefined) setInnerCollapsed(next)
    onCollapsedChange?.(next)
  }

  return (
    <aside
      data-wii-sidebar-nav=""
      data-collapsed={collapsed ? '' : undefined}
      aria-label={resolvedAriaLabel}
      className={cn('wii-sidebar-shell', className)}
    >
      <div className="wii-sidebar-shell-head">
        <div className="wii-sidebar-brand">
          <span className="wii-sidebar-brand-icon" aria-hidden="true">
            {brandIcon ?? (
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                <path d="M3 6.5 6.6 14 10 8.6 13.4 14 17 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
          <span className="wii-sidebar-brand-title">{title}</span>
        </div>
        {collapsible && (
          <IconButton
            size="xs"
            variant="ghost"
            className="wii-sidebar-collapse"
            aria-label={collapsed ? text('expandSidebar') : text('collapseSidebar')}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelIcon />
          </IconButton>
        )}
      </div>

      <nav className="wii-sidebar-nav" aria-label={resolvedAriaLabel}>
        {action && (
          <Button
            variant="primary"
            className="wii-sidebar-action"
            aria-label={action.label}
            title={collapsed ? action.label : undefined}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            {action.icon && (
              <span className="wii-sidebar-action-icon" aria-hidden="true">
                {action.icon}
              </span>
            )}
            <span className="wii-sidebar-action-label">{action.label}</span>
          </Button>
        )}

        <div className="wii-sidebar-groups">
          {groups.map(group => (
            <section key={group.id} className="wii-sidebar-group" aria-label={group.label ?? group.id}>
              {group.label && <h3 className="wii-sidebar-group-title">{group.label}</h3>}
              <ul className="wii-sidebar-list">
                {group.items.map(item => {
                  const content = (
                    <>
                      {item.icon && (
                        <span className="wii-sidebar-item-icon" aria-hidden="true">
                          {item.icon}
                        </span>
                      )}
                      <span className="wii-sidebar-item-label">{item.label}</span>
                      {item.badge !== undefined && item.badge !== null && (
                        <Badge size="sm" tone="neutral" className="wii-sidebar-item-badge">
                          {item.badge}
                        </Badge>
                      )}
                    </>
                  )
                  return (
                    <li key={item.id} className="wii-sidebar-list-item">
                      {item.href && !item.disabled ? (
                        <a
                          href={item.href}
                          className="wii-sidebar-link"
                          data-active={item.active ? '' : undefined}
                          aria-current={item.active ? 'page' : undefined}
                          aria-label={collapsed ? item.label : undefined}
                          title={collapsed ? item.label : undefined}
                          onClick={event => {
                            if (item.onSelect) {
                              event.preventDefault()
                              item.onSelect()
                            }
                          }}
                        >
                          {content}
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="wii-sidebar-link"
                          data-active={item.active ? '' : undefined}
                          aria-current={item.active ? 'page' : undefined}
                          aria-label={collapsed ? item.label : undefined}
                          title={collapsed ? item.label : undefined}
                          disabled={item.disabled}
                          onClick={() => item.onSelect?.()}
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>

        {footer && <div className="wii-sidebar-footer">{footer}</div>}
      </nav>
    </aside>
  )
}
