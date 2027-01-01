import { useId, type ComponentPropsWithRef, type CSSProperties, type ReactNode } from 'react'
import { cn } from './cn.js'

export type SettingsGroupProps = Omit<ComponentPropsWithRef<'section'>, 'title'> & {
  /** Optional section heading. */
  title?: ReactNode
  description?: ReactNode
  density?: 'default' | 'compact'
  /** Show hairline separators between direct rows. */
  dividers?: boolean
}

export function SettingsGroup({ title, description, density = 'default', dividers = true,
  children, className, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...props }: SettingsGroupProps) {
  const id = useId()
  const labelId = `${id}-heading`
  const noteId = `${id}-description`
  return (
    <section {...props} className={cn('wii-settings-group', className)} data-wii-settings-group=""
      data-density={density} data-dividers={dividers ? '' : undefined}
      aria-labelledby={labelledBy ?? (title != null ? labelId : undefined)}
      aria-describedby={[describedBy, description != null ? noteId : undefined].filter(Boolean).join(' ') || undefined}>
      {(title != null || description != null) && <header className="wii-settings-group-header">
        {title != null && <h3 id={labelId} className="wii-settings-group-title">{title}</h3>}
        {description != null && <div id={noteId} className="wii-settings-group-description">{description}</div>}
      </header>}
      {children}
    </section>
  )
}

export type SettingsRowProps = Omit<ComponentPropsWithRef<'fieldset'>, 'label' | 'children'> & {
  label: ReactNode
  /** Associate the text label with this control ID. Without one the row is a labelled group. */
  htmlFor?: string
  /** Optional control-side help outside the label; can contain its own button. */
  labelAdornment?: ReactNode
  description?: ReactNode
  error?: ReactNode
  /** IDs may be referenced by nested controls' aria-describedby without replacing host IDs. */
  descriptionId?: string
  errorId?: string
  /** Width of the desktop control column, numeric values in CSS pixels. */
  controlWidth?: number | string
  children: ReactNode
}

function cssWidth(value?: number | string): string | undefined {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? `${value}px` : undefined
  return value
}

export function SettingsRow({ label, htmlFor, labelAdornment, description, error,
  descriptionId, errorId, controlWidth, disabled, children, style, className,
  'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...props }: SettingsRowProps) {
  const id = useId()
  const labelId = `${id}-label`
  const noteId = descriptionId ?? `${id}-description`
  const issueId = errorId ?? `${id}-error`
  const rowStyle = cssWidth(controlWidth)
  const hasError = error != null && error !== false && error !== ''
  const hasDescription = description != null && description !== false && description !== ''
  const resolvedDescription = [...new Set([...(describedBy?.split(/\s+/) ?? []), hasDescription ? noteId : '', hasError ? issueId : ''].filter(Boolean))].join(' ') || undefined
  return (
    <fieldset {...props} disabled={disabled} className={cn('wii-settings-row', className)}
      data-wii-settings-row="" data-invalid={hasError ? '' : undefined}
      aria-invalid={props['aria-invalid'] ?? (hasError || undefined)}
      aria-labelledby={labelledBy ?? labelId} aria-describedby={resolvedDescription}
      style={{ ...style, ...(rowStyle ? { '--wii-settings-control-width': rowStyle } : {}) } as CSSProperties}>
      <div className="wii-settings-row-layout">
        <div className="wii-settings-row-info">
        <div className="wii-settings-row-heading">
          {htmlFor ? <label id={labelId} htmlFor={htmlFor} className="wii-settings-row-label">{label}</label>
            : <span id={labelId} className="wii-settings-row-label">{label}</span>}
          {labelAdornment != null && <span className="wii-settings-label-adornment">{labelAdornment}</span>}
        </div>
        {hasDescription && <div id={noteId} className="wii-settings-row-description">{description}</div>}
      </div>
        <div className="wii-settings-row-controls">
          {children}
          {hasError && <div id={issueId} className="wii-settings-row-error">{error}</div>}
        </div>
      </div>
    </fieldset>
  )
}
