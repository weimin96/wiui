import {
  useId,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

export type InspectorRootProps = ComponentPropsWithRef<'aside'> & {
  title: string
  actions?: ReactNode
}

function InspectorRoot({ title, actions, className, children, ...props }: InspectorRootProps) {
  return (
    <aside
      {...props}
      aria-label={title}
      data-wii-inspector=""
      className={cn('wii-inspector', className)}
    >
      <div className="wii-inspector-header">
        <strong className="wii-inspector-title">{title}</strong>
        {actions && <div className="wii-inspector-actions">{actions}</div>}
      </div>
      <div className="wii-inspector-body">{children}</div>
    </aside>
  )
}

export type InspectorSectionProps = {
  title: string
  defaultOpen?: boolean
  children: ReactNode
  className?: string
}

function InspectorSection({
  title,
  defaultOpen = true,
  children,
  className,
}: InspectorSectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  return (
    <section
      data-wii-inspector-section=""
      data-open={open ? '' : undefined}
      className={cn('wii-inspector-section', className)}
    >
      <button
        type="button"
        className="wii-inspector-section-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
      >
        <span>{title}</span>
        <span aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div id={panelId} className="wii-inspector-section-body">
          {children}
        </div>
      )}
    </section>
  )
}

export type InspectorRowProps = {
  label: string
  error?: string
  children: ReactNode
  className?: string
}

function InspectorRow({ label, error, children, className }: InspectorRowProps) {
  return (
    <div
      data-wii-inspector-row=""
      data-invalid={error ? '' : undefined}
      className={cn('wii-inspector-row', className)}
    >
      <span className="wii-inspector-row-label">{label}</span>
      <div className="wii-inspector-row-control">
        {children}
        {error && (
          <p role="alert" className="wii-form-error">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

export const Inspector = {
  Root: InspectorRoot,
  Section: InspectorSection,
  Row: InspectorRow,
}

function StatusBarRoot({ className, ...props }: ComponentPropsWithRef<'footer'>) {
  return (
    <footer
      {...props}
      role="status"
      aria-live="polite"
      data-wii-status-bar=""
      className={cn('wii-status-bar', className)}
    />
  )
}

function StatusBarSection({
  align = 'start',
  className,
  ...props
}: ComponentPropsWithRef<'div'> & { align?: 'start' | 'end' }) {
  return (
    <div
      {...props}
      data-align={align}
      className={cn('wii-status-bar-section', className)}
    />
  )
}

function StatusBarItem({ className, ...props }: ComponentPropsWithRef<'span'>) {
  return <span {...props} className={cn('wii-status-bar-item', className)} />
}

export const StatusBar = {
  Root: StatusBarRoot,
  Section: StatusBarSection,
  Item: StatusBarItem,
}

export type WorkspaceProps = {
  header?: ReactNode
  sidebar?: ReactNode
  inspector?: ReactNode
  statusBar?: ReactNode
  children: ReactNode
  className?: string
}

export function Workspace({
  header,
  sidebar,
  inspector,
  statusBar,
  children,
  className,
}: WorkspaceProps) {
  return (
    <div data-wii-workspace="" className={cn('wii-workspace', className)}>
      {header && <div className="wii-workspace-header">{header}</div>}
      <div className="wii-workspace-body">
        {sidebar && <div className="wii-workspace-sidebar">{sidebar}</div>}
        <div className="wii-workspace-main">{children}</div>
        {inspector && <div className="wii-workspace-inspector">{inspector}</div>}
      </div>
      {statusBar && <div className="wii-workspace-footer">{statusBar}</div>}
    </div>
  )
}
