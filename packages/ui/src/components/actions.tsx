import type { ComponentPropsWithRef, ReactNode } from 'react'
import { Button, type ButtonSize, type ButtonVariant } from './button.js'
import { cn } from './cn.js'
import { DropdownMenu } from './dropdown-menu.js'

export type LinkProps = ComponentPropsWithRef<'a'> & {
  external?: boolean
  underline?: 'hover' | 'always' | 'none'
}

export function Link({
  external = false,
  underline = 'hover',
  rel,
  target,
  className,
  ...props
}: LinkProps) {
  const safeTarget = external ? (target ?? '_blank') : target
  const safeRel = external ? (rel ?? 'noopener noreferrer') : rel
  return (
    <a
      {...props}
      target={safeTarget}
      rel={safeRel}
      data-wii-link=""
      data-underline={underline}
      className={cn('wii-link', className)}
    />
  )
}

export type ButtonGroupProps = ComponentPropsWithRef<'div'> & {
  orientation?: 'horizontal' | 'vertical'
  'aria-label'?: string
}

export function ButtonGroup({
  orientation = 'horizontal',
  className,
  ...props
}: ButtonGroupProps) {
  return (
    <div
      {...props}
      role="group"
      data-wii-button-group=""
      data-orientation={orientation}
      className={cn('wii-button-group', className)}
    />
  )
}

export type SplitButtonItem = {
  id: string
  label: string
  danger?: boolean
  disabled?: boolean
  onSelect: () => void
}

export type SplitButtonProps = {
  label: ReactNode
  onPrimaryClick: () => void
  items: SplitButtonItem[]
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  disabled?: boolean
  menuLabel?: string
  className?: string
}

export function SplitButton({
  label,
  onPrimaryClick,
  items,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  menuLabel = '更多操作',
  className,
}: SplitButtonProps) {
  return (
    <ButtonGroup className={cn('wii-split-button', className)} aria-label={typeof label === 'string' ? label : undefined}>
      <Button
        variant={variant}
        size={size}
        loading={loading}
        disabled={disabled}
        onClick={onPrimaryClick}
      >
        {label}
      </Button>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <Button
            variant={variant}
            size={size}
            disabled={disabled || loading}
            aria-label={menuLabel}
            className="wii-split-button-caret"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          {items.map(item => (
            <DropdownMenu.Item
              key={item.id}
              danger={item.danger}
              disabled={item.disabled}
              onSelect={item.onSelect}
            >
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </ButtonGroup>
  )
}
