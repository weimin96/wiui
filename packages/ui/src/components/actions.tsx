import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { Button, ButtonGroupContext, type ButtonSize, type ButtonVariant } from './button.js'
import { cn } from './cn.js'
import { DropdownMenu } from './dropdown-menu.js'
import { useLocale, useText } from './locale.js'
import { Slot } from './slot.js'

export type LinkTone = 'default' | 'muted' | 'danger'

export type LinkProps = ComponentPropsWithRef<'a'> & {
  external?: boolean
  showExternalIcon?: boolean
  underline?: 'hover' | 'always' | 'none'
  tone?: LinkTone
  disabled?: boolean
  asChild?: boolean
}

function ExternalLinkIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="wii-link-external-icon"
      aria-hidden="true"
    >
      <path d="M6.5 3.5H3.8a1.3 1.3 0 0 0-1.3 1.3v7.4a1.3 1.3 0 0 0 1.3 1.3h7.4a1.3 1.3 0 0 0 1.3-1.3V9.5" />
      <path d="M9.5 2.5h4v4M13.3 2.7 7.5 8.5" />
    </svg>
  )
}

export function Link({
  external = false,
  showExternalIcon = false,
  underline = 'hover',
  tone = 'default',
  disabled = false,
  asChild = false,
  href,
  rel,
  target,
  onClick,
  className,
  children,
  ref,
  ...props
}: LinkProps) {
  const text = useText()
  const safeTarget = external ? (target ?? '_blank') : target
  const safeRel = external ? (rel ?? 'noopener noreferrer') : rel

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onClick?.(event)
  }

  const sharedProps = {
    'aria-disabled': disabled ? true : undefined,
    'data-wii-link': '',
    'data-underline': underline,
    'data-tone': tone,
    'data-disabled': disabled ? '' : undefined,
    className: cn('wii-link', className),
  }

  if (asChild) {
    return (
      <Slot
        {...(props as Record<string, unknown>)}
        {...sharedProps}
        ref={ref as Ref<HTMLElement>}
        onClick={handleClick as unknown as (e: MouseEvent<HTMLElement>) => void}
      >
        {children}
      </Slot>
    )
  }

  return (
    <a
      {...props}
      ref={ref}
      href={disabled ? undefined : href}
      target={safeTarget}
      rel={safeRel}
      tabIndex={disabled ? -1 : props.tabIndex}
      {...sharedProps}
      onClick={handleClick}
    >
      {children}
      {external && showExternalIcon && (
        <>
          <ExternalLinkIcon />
          <span className="wii-sr-only">{text('newWindowSuffix')}</span>
        </>
      )}
    </a>
  )
}

export type ButtonGroupProps = ComponentPropsWithRef<'div'> & {
  orientation?: 'horizontal' | 'vertical'
  /** Visually join adjacent buttons with seamless inner edges. */
  attached?: boolean
  /** Propagate variant, size, disabled, or softDisabled to child Buttons. */
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  softDisabled?: boolean
  /** Controlled selected value for segmented/toggle ButtonGroup (matches Button `groupValue`). */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  'aria-label'?: string
}

export function ButtonGroup({
  orientation = 'horizontal',
  attached = true,
  variant,
  size,
  disabled,
  softDisabled,
  value: controlledValue,
  defaultValue,
  onValueChange,
  onKeyDown,
  className,
  children,
  ...props
}: ButtonGroupProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled
  const groupRef = useRef<HTMLDivElement | null>(null)

  const onSelectValue = useCallback(
    (next: string) => {
      if (!isControlled) setUncontrolled(next)
      onValueChange?.(next)
    },
    [isControlled, onValueChange],
  )

  const ctxValue = useMemo(
    () => ({
      variant,
      size,
      disabled,
      softDisabled,
      value,
      onSelectValue: value !== undefined || onValueChange ? onSelectValue : undefined,
    }),
    [variant, size, disabled, softDisabled, value, onValueChange, onSelectValue],
  )

  const { dir } = useLocale()
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const rtlHorizontal = orientation === 'horizontal' && dir === 'rtl'
    const prevKey = orientation === 'vertical' ? 'ArrowUp' : rtlHorizontal ? 'ArrowRight' : 'ArrowLeft'
    const nextKey = orientation === 'vertical' ? 'ArrowDown' : rtlHorizontal ? 'ArrowLeft' : 'ArrowRight'
    if (![prevKey, nextKey, 'Home', 'End'].includes(event.key)) return

    const buttons = Array.from(
      groupRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [],
    )
    if (buttons.length < 2) return
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (currentIndex === -1) return

    event.preventDefault()
    let targetIndex = currentIndex
    if (event.key === nextKey) targetIndex = (currentIndex + 1) % buttons.length
    else if (event.key === prevKey) targetIndex = (currentIndex - 1 + buttons.length) % buttons.length
    else if (event.key === 'Home') targetIndex = 0
    else if (event.key === 'End') targetIndex = buttons.length - 1
    buttons[targetIndex]?.focus()
  }

  return (
    <ButtonGroupContext.Provider value={ctxValue}>
      <div
        {...props}
        ref={groupRef}
        role="group"
        data-wii-button-group=""
        data-orientation={orientation}
        data-attached={attached ? '' : undefined}
        className={cn('wii-button-group', className)}
        onKeyDown={handleKeyDown}
      >
        {children}
      </div>
    </ButtonGroupContext.Provider>
  )
}

export type SplitButtonItem = {
  id: string
  label: string
  description?: string
  icon?: ReactNode
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  onSelect: () => void
}

export type SplitButtonProps = {
  label?: ReactNode
  onPrimaryClick?: () => void
  items: SplitButtonItem[]
  /** When true, selecting an item from the menu makes it the active primary action (GitHub Merge pattern). */
  selectable?: boolean
  selectedId?: string
  defaultSelectedId?: string
  onSelectedIdChange?: (id: string) => void
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  disabled?: boolean
  menuDisabled?: boolean
  menuLabel?: string
  className?: string
  ref?: Ref<HTMLButtonElement>
}

export function SplitButton({
  label,
  onPrimaryClick,
  items,
  selectable = false,
  selectedId: controlledSelectedId,
  defaultSelectedId,
  onSelectedIdChange,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  menuDisabled = false,
  menuLabel,
  className,
  ref,
}: SplitButtonProps) {
  const text = useText()
  const resolvedMenuLabel = menuLabel ?? text('moreActions')
  const [uncontrolledId, setUncontrolledId] = useState(defaultSelectedId ?? items[0]?.id ?? '')
  const isControlled = controlledSelectedId !== undefined
  const activeId = isControlled ? controlledSelectedId : uncontrolledId
  const activeItem = selectable ? items.find(i => i.id === activeId) ?? items[0] : undefined

  const resolvedLabel = selectable && activeItem ? activeItem.label : label
  const handlePrimary = () => {
    if (selectable && activeItem) {
      activeItem.onSelect()
      return
    }
    onPrimaryClick?.()
  }

  return (
    <ButtonGroup
      className={cn('wii-split-button', className)}
      aria-label={typeof resolvedLabel === 'string' ? resolvedLabel : undefined}
    >
      <Button
        ref={ref}
        variant={variant}
        size={size}
        loading={loading}
        disabled={disabled}
        leftIcon={selectable ? activeItem?.icon : undefined}
        onClick={handlePrimary}
      >
        {resolvedLabel}
      </Button>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <Button
            variant={variant}
            size={size}
            disabled={disabled || menuDisabled || loading}
            aria-label={resolvedMenuLabel}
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
              onSelect={() => {
                if (selectable) {
                  if (!isControlled) setUncontrolledId(item.id)
                  onSelectedIdChange?.(item.id)
                } else {
                  item.onSelect()
                }
              }}
            >
              <span className="wii-split-item-body">
                {item.icon && <span className="wii-split-item-icon" aria-hidden="true">{item.icon}</span>}
                <span className="wii-split-item-copy">
                  <span className="wii-split-item-label">
                    {item.label}
                    {selectable && activeItem?.id === item.id && <span aria-hidden="true"> ✓</span>}
                  </span>
                  {item.description && <span className="wii-split-item-desc">{item.description}</span>}
                </span>
                {item.shortcut && <kbd className="wii-icon-button-kbd">{item.shortcut}</kbd>}
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </ButtonGroup>
  )
}
