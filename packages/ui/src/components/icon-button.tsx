import type { ReactNode } from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'
import { Tooltip } from './tooltip.js'

export type IconButtonProps = Omit<ButtonProps, 'aria-label'> & {
  'aria-label': string
  /** Optional hover/focus tooltip text; defaults to none unless provided or shortcut is set. */
  tooltip?: ReactNode
  /** Optional keyboard shortcut hint displayed inside the tooltip (e.g. '⌘K'). */
  shortcut?: string
  /** Optional notification dot (`true`) or count/text badge (`number | string`). */
  badge?: boolean | number | string
}

export function IconButton({
  variant = 'ghost',
  size = 'md',
  tooltip,
  shortcut,
  badge,
  className,
  children,
  ...props
}: IconButtonProps) {
  const showBadge = badge !== undefined && badge !== false && badge !== 0
  const isDotBadge = badge === true

  const button = (
    <Button
      {...props}
      variant={variant}
      size={size}
      data-wii-icon-button=""
      className={cn('wii-icon-button', className)}
    >
      {children}
      {showBadge && (
        <span
          className={cn('wii-icon-button-badge', isDotBadge && 'wii-icon-button-badge-dot')}
          aria-hidden="true"
        >
          {isDotBadge ? null : badge}
        </span>
      )}
    </Button>
  )

  if (tooltip === undefined && !shortcut) {
    return button
  }

  const tooltipContent = (
    <span className="wii-icon-button-tooltip-copy">
      <span>{tooltip ?? props['aria-label']}</span>
      {shortcut && <kbd className="wii-icon-button-kbd">{shortcut}</kbd>}
    </span>
  )

  return (
    <Tooltip.Root>
      <Tooltip.Trigger>{button}</Tooltip.Trigger>
      <Tooltip.Content>{tooltipContent}</Tooltip.Content>
    </Tooltip.Root>
  )
}
