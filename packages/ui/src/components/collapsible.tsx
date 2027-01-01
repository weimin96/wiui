import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type ComponentPropsWithRef,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'
import { cn } from './cn.js'
import { Slot } from './slot.js'

type CollapsibleContextValue = {
  open: boolean
  disabled: boolean
  contentId: string
  toggle: () => void
}

const CollapsibleContext = createContext<CollapsibleContextValue | null>(null)

export type CollapsibleRootProps = ComponentPropsWithRef<'div'> & {
  density?: 'default' | 'compact'
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

function CollapsibleRoot({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  density,
  className,
  children,
  ...props
}: CollapsibleRootProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolled
  const contentId = useId()

  const toggle = useCallback(() => {
    if (disabled) return
    const next = !open
    if (!isControlled) setUncontrolled(next)
    onOpenChange?.(next)
  }, [disabled, open, isControlled, onOpenChange])

  const ctx = useMemo(
    () => ({ open, disabled, contentId, toggle }),
    [open, disabled, contentId, toggle],
  )

  return (
    <CollapsibleContext.Provider value={ctx}>
      <div
        {...props}
        data-wii-collapsible=""
        data-density={density}
        data-state={open ? 'open' : 'closed'}
        data-disabled={disabled ? '' : undefined}
        className={cn('wii-collapsible', className)}
      >
        {children}
      </div>
    </CollapsibleContext.Provider>
  )
}

export type CollapsibleTriggerProps = ComponentPropsWithRef<'button'> & {
  asChild?: boolean
  /** Add a decorative state chevron to the default button. Slotted triggers own their markup. */
  indicator?: boolean
}

function CollapsibleTrigger({
  asChild = false,
  indicator = false,
  className,
  children,
  onClick,
  ref,
  ...props
}: CollapsibleTriggerProps) {
  const ctx = useContext(CollapsibleContext)
  if (!ctx) throw new Error('Collapsible.Trigger must be used inside Collapsible.Root')

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (ctx.disabled) {
      event.preventDefault()
      return
    }
    onClick?.(event)
    if (!event.defaultPrevented) ctx.toggle()
  }

  const shared = {
    'aria-expanded': ctx.open,
    'aria-controls': ctx.contentId,
    'aria-disabled': ctx.disabled ? true : undefined,
    'data-wii-collapsible-trigger': '',
    'data-state': ctx.open ? 'open' : 'closed',
    className: cn('wii-collapsible-trigger', className),
  }

  if (asChild) {
    return (
      <Slot
        {...(props as Record<string, unknown>)}
        {...shared}
        ref={ref as Ref<HTMLElement>}
        onClick={handleClick as unknown as (e: MouseEvent<HTMLElement>) => void}
      >
        {children}
      </Slot>
    )
  }

  return (
    <button {...props} ref={ref} type="button" disabled={ctx.disabled} {...shared} onClick={handleClick}>
      {children}
      {indicator && <svg aria-hidden="true" className="wii-collapsible-chevron" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4" /></svg>}
    </button>
  )
}

export type CollapsibleContentProps = ComponentPropsWithRef<'div'> & {
  /** Retain children and their state while the closed region is hidden and inert. */
  keepMounted?: boolean
  children?: ReactNode
}

function CollapsibleContent({ keepMounted = false, className, children, ...props }: CollapsibleContentProps) {
  const ctx = useContext(CollapsibleContext)
  if (!ctx) throw new Error('Collapsible.Content must be used inside Collapsible.Root')
  if (!ctx.open && !keepMounted) return null
  return (
    <div
      {...props}
      id={ctx.contentId}
      data-wii-collapsible-content=""
      hidden={!ctx.open || props.hidden}
      inert={!ctx.open || props.inert}
      data-state={ctx.open ? 'open' : 'closed'}
      className={cn('wii-collapsible-content', className)}
    >
      {children}
    </div>
  )
}

export const Collapsible = {
  Root: CollapsibleRoot,
  Trigger: CollapsibleTrigger,
  Content: CollapsibleContent,
}
