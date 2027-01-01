import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { cn } from './cn.js'

type AccordionContextValue = {
  openValues: string[]
  toggle: (value: string) => void
  disabled: boolean
  rootRef: React.RefObject<HTMLDivElement | null>
}

const AccordionContext = createContext<AccordionContextValue | null>(null)

type AccordionItemContextValue = {
  value: string
  open: boolean
  disabled: boolean
  triggerId: string
  contentId: string
}

const AccordionItemContext = createContext<AccordionItemContextValue | null>(null)

export type AccordionRootProps = Omit<ComponentPropsWithRef<'div'>, 'defaultValue'> & {
  density?: 'default' | 'compact'
  type?: 'single' | 'multiple'
  /** Allow closing the last open item in `single` mode (default true). */
  collapsible?: boolean
  value?: string | string[]
  defaultValue?: string | string[]
  onValueChange?: (value: string | string[]) => void
  disabled?: boolean
}

function toArray(val: string | string[] | undefined): string[] {
  if (val === undefined) return []
  return Array.isArray(val) ? val : val ? [val] : []
}

function AccordionRoot({
  type = 'single',
  collapsible = true,
  value: controlledValue,
  defaultValue,
  onValueChange,
  disabled = false,
  density,
  className,
  children,
  ...props
}: AccordionRootProps) {
  const [uncontrolled, setUncontrolled] = useState<string[]>(() => toArray(defaultValue))
  const isControlled = controlledValue !== undefined
  const openValues = useMemo(
    () => (isControlled ? toArray(controlledValue) : uncontrolled),
    [isControlled, controlledValue, uncontrolled],
  )
  const rootRef = useRef<HTMLDivElement | null>(null)

  const toggle = useCallback(
    (itemValue: string) => {
      if (disabled) return
      let next: string[]
      const isOpen = openValues.includes(itemValue)
      if (type === 'single') {
        if (isOpen) {
          if (!collapsible) return
          next = []
        } else {
          next = [itemValue]
        }
      } else {
        next = isOpen ? openValues.filter(v => v !== itemValue) : [...openValues, itemValue]
      }
      if (!isControlled) setUncontrolled(next)
      onValueChange?.(type === 'single' ? (next[0] ?? '') : next)
    },
    [disabled, openValues, type, collapsible, isControlled, onValueChange],
  )

  const ctx = useMemo<AccordionContextValue>(
    () => ({ openValues, toggle, disabled, rootRef }),
    [openValues, toggle, disabled],
  )

  return (
    <AccordionContext.Provider value={ctx}>
      <div
        {...props}
        ref={rootRef}
        data-wii-accordion=""
        data-density={density}
        data-type={type}
        className={cn('wii-accordion', className)}
      >
        {children}
      </div>
    </AccordionContext.Provider>
  )
}

export type AccordionItemProps = ComponentPropsWithRef<'div'> & {
  value: string
  disabled?: boolean
}

function AccordionItem({ value, disabled: itemDisabled = false, className, children, ...props }: AccordionItemProps) {
  const root = useContext(AccordionContext)
  if (!root) throw new Error('Accordion.Item must be used inside Accordion.Root')
  const baseId = useId()
  const open = root.openValues.includes(value)
  const disabled = root.disabled || itemDisabled

  const itemCtx = useMemo<AccordionItemContextValue>(
    () => ({
      value,
      open,
      disabled,
      triggerId: `${baseId}-trigger`,
      contentId: `${baseId}-content`,
    }),
    [value, open, disabled, baseId],
  )

  return (
    <AccordionItemContext.Provider value={itemCtx}>
      <div
        {...props}
        data-wii-accordion-item=""
        data-state={open ? 'open' : 'closed'}
        data-disabled={disabled ? '' : undefined}
        className={cn('wii-accordion-item', className)}
      >
        {children}
      </div>
    </AccordionItemContext.Provider>
  )
}

export type AccordionTriggerProps = ComponentPropsWithRef<'button'>

function AccordionTrigger({ className, children, onClick, onKeyDown, ...props }: AccordionTriggerProps) {
  const root = useContext(AccordionContext)
  const item = useContext(AccordionItemContext)
  if (!root || !item) throw new Error('Accordion.Trigger must be used inside Accordion.Item')

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

    const triggers = Array.from(
      root.rootRef.current?.querySelectorAll<HTMLButtonElement>(
        '[data-wii-accordion-trigger]:not(:disabled)',
      ) ?? [],
    )
    const idx = triggers.indexOf(event.currentTarget)
    if (idx === -1 || triggers.length < 2) return
    event.preventDefault()

    let nextIdx = idx
    if (event.key === 'ArrowDown') nextIdx = (idx + 1) % triggers.length
    else if (event.key === 'ArrowUp') nextIdx = (idx - 1 + triggers.length) % triggers.length
    else if (event.key === 'Home') nextIdx = 0
    else if (event.key === 'End') nextIdx = triggers.length - 1
    triggers[nextIdx]?.focus()
  }

  return (
    <h3 className="wii-accordion-header">
      <button
        {...props}
        id={item.triggerId}
        type="button"
        disabled={item.disabled}
        aria-expanded={item.open}
        aria-controls={item.contentId}
        data-wii-accordion-trigger=""
        data-state={item.open ? 'open' : 'closed'}
        className={cn('wii-accordion-trigger', className)}
        onClick={event => {
          onClick?.(event)
          if (!event.defaultPrevented && !item.disabled) root.toggle(item.value)
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="wii-accordion-title">{children}</span>
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="wii-accordion-chevron"
          aria-hidden="true"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
    </h3>
  )
}

export type AccordionContentProps = ComponentPropsWithRef<'div'> & {
  /** Retain children and their state while the closed region is hidden and inert. */
  keepMounted?: boolean
  children?: ReactNode
}

function AccordionContent({ keepMounted = false, className, children, ...props }: AccordionContentProps) {
  const item = useContext(AccordionItemContext)
  if (!item) throw new Error('Accordion.Content must be used inside Accordion.Item')
  if (!item.open && !keepMounted) return null
  return (
    <div
      {...props}
      id={item.contentId}
      role="region"
      aria-labelledby={item.triggerId}
      data-wii-accordion-content=""
      hidden={!item.open || props.hidden}
      inert={!item.open || props.inert}
      data-state={item.open ? 'open' : 'closed'}
      className={cn('wii-accordion-content', className)}
    >
      {children}
    </div>
  )
}

export const Accordion = {
  Root: AccordionRoot,
  Item: AccordionItem,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
}
