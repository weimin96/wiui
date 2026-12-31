import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { DropdownMenu } from './dropdown-menu.js'
import { useLocale, useText } from './locale.js'
import { IconButton } from './icon-button.js'
import { useUIOptions } from './provider.js'

export type WorkspaceTab = {
  id: string
  label: string
  icon?: ReactNode
  dirty?: boolean
  closable?: boolean
  controls?: string
}

export type WorkspaceTabsProps = Omit<ComponentPropsWithRef<'div'>, 'onChange' | 'children'> & {
  tabs: WorkspaceTab[]
  activeId: string
  onActiveChange: (id: string) => void
  onClose?: (id: string) => void
  onAdd?: () => void
  addLabel?: string
  label?: string
  menuThreshold?: number
}

function ChevronIcon({ direction }: { direction: 'left' | 'right' | 'down' }) {
  const path =
    direction === 'left' ? 'm9.5 4-4 4 4 4' : direction === 'right' ? 'm6.5 4 4 4-4 4' : 'm4 6 4 4 4-4'
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

export function WorkspaceTabs({
  tabs,
  activeId,
  onActiveChange,
  onClose,
  onAdd,
  addLabel,
  label,
  menuThreshold = 3,
  className,
  ...props
}: WorkspaceTabsProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedAddLabel = addLabel ?? text('newTab')
  const resolvedLabel = label ?? text('workspaceTabs')
  const { motion } = useUIOptions()
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const [scrollState, setScrollState] = useState({ left: false, right: false })
  const reduced =
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const measure = () => {
      const left = el.scrollLeft > 1
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setScrollState(prev => (prev.left === left && prev.right === right ? prev : { left, right }))
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(el)
    }
    window.addEventListener('resize', measure)
    return () => {
      el.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
      observer?.disconnect()
    }
  }, [tabs.length])

  useEffect(() => {
    const active = tabRefs.current.get(activeId)
    active?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [activeId])

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({
      left: direction * Math.max(140, el.clientWidth * 0.65),
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  const closeTab = (tab: WorkspaceTab) => {
    if (!onClose || tab.closable === false) return
    onClose(tab.id)
  }

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    tab: WorkspaceTab,
  ) => {
    const index = tabs.findIndex(entry => entry.id === tab.id)
    if (index === -1) return
    if (event.key === 'Delete' && onClose && tab.closable !== false) {
      event.preventDefault()
      closeTab(tab)
      return
    }
    if (event.key === 'Backspace' && onClose && tab.closable !== false) {
      event.preventDefault()
      closeTab(tab)
      return
    }
    let next: WorkspaceTab | undefined
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === nextKey) next = tabs[(index + 1) % tabs.length]
    else if (event.key === prevKey) next = tabs[(index - 1 + tabs.length) % tabs.length]
    else if (event.key === 'Home') next = tabs[0]
    else if (event.key === 'End') next = tabs[tabs.length - 1]
    if (!next) return
    event.preventDefault()
    onActiveChange(next.id)
    requestAnimationFrame(() => tabRefs.current.get(next.id)?.focus())
  }

  return (
    <div
      {...props}
      data-wii-workspace-tabs=""
      className={cn('wii-workspace-tabs', className)}
    >
      <div className="wii-workspace-tabs-bar">
        {scrollState.left && (
          <IconButton
            className="wii-workspace-tabs-scroll-btn"
            size="xs"
            variant="ghost"
            aria-label={text('scrollTabsLeft')}
            onClick={() => scrollBy(-1)}
          >
            <ChevronIcon direction="left" />
          </IconButton>
        )}
        <div
          ref={scrollRef}
          role="tablist"
          aria-label={resolvedLabel}
          className="wii-workspace-tabs-scroll"
        >
          {tabs.map(tab => {
            const active = tab.id === activeId
            const closable = Boolean(onClose) && tab.closable !== false
            return (
              <div
                key={tab.id}
                role="presentation"
                className="wii-workspace-tab"
                data-active={active ? '' : undefined}
                data-dirty={tab.dirty ? '' : undefined}
              >
                <button
                  ref={node => {
                    if (node) tabRefs.current.set(tab.id, node)
                    else tabRefs.current.delete(tab.id)
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={tab.controls}
                  aria-label={tab.dirty ? text('unsavedSuffix', tab.label) : undefined}
                  tabIndex={active ? 0 : -1}
                  data-wii-workspace-tab=""
                  className="wii-workspace-tab-main"
                  onClick={() => onActiveChange(tab.id)}
                  onAuxClick={event => {
                    if (event.button === 1) {
                      event.preventDefault()
                      closeTab(tab)
                    }
                  }}
                  onKeyDown={event => handleKeyDown(event, tab)}
                >
                  {tab.icon && <span className="wii-workspace-tab-icon">{tab.icon}</span>}
                  <span className="wii-workspace-tab-label">{tab.label}</span>
                  {tab.dirty && <span className="wii-workspace-tab-dirty" aria-hidden="true" />}
                  {closable && (
                    <span
                      className="wii-workspace-tab-close"
                      data-wii-workspace-tab-close=""
                      title={text('closeTab', tab.label)}
                      onClick={event => {
                        event.preventDefault()
                        event.stopPropagation()
                        closeTab(tab)
                      }}
                    >
                      <CloseIcon />
                    </span>
                  )}
                </button>
              </div>
            )
          })}
        </div>
        {scrollState.right && (
          <IconButton
            className="wii-workspace-tabs-scroll-btn"
            size="xs"
            variant="ghost"
            aria-label={text('scrollTabsRight')}
            onClick={() => scrollBy(1)}
          >
            <ChevronIcon direction="right" />
          </IconButton>
        )}
        {tabs.length > menuThreshold && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <Button size="xs" variant="ghost" className="wii-workspace-tabs-menu" aria-label={text('allTabs')}>
                <ChevronIcon direction="down" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content>
              {tabs.map(tab => (
                <DropdownMenu.Item
                  key={tab.id}
                  onSelect={() => onActiveChange(tab.id)}
                >
                  <span className="wii-workspace-tabs-menu-item">
                    <span>{tab.label}</span>
                    {tab.dirty && <span className="wii-workspace-tab-dirty" aria-hidden="true" />}
                  </span>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        )}
        {onAdd && (
          <Button
            className="wii-workspace-tabs-add"
            size="xs"
            variant="ghost"
            aria-label={resolvedAddLabel}
            onClick={onAdd}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </Button>
        )}
      </div>
    </div>
  )
}
