import { useRef, type ComponentPropsWithRef, type KeyboardEvent } from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'

export type ToolbarRootProps = ComponentPropsWithRef<'div'> & {
  'aria-label': string
}

function ToolbarRoot({ className, onKeyDown, ...props }: ToolbarRootProps) {
  const ref = useRef<HTMLDivElement | null>(null)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [role="button"]:not([aria-disabled="true"])') ?? [],
    )
    if (items.length === 0) return
    const idx = items.indexOf(document.activeElement as HTMLElement)
    if (idx === -1) return

    let next: HTMLElement | undefined
    if (event.key === 'ArrowRight') next = items[(idx + 1) % items.length]
    else if (event.key === 'ArrowLeft') next = items[(idx - 1 + items.length) % items.length]
    else if (event.key === 'Home') next = items[0]
    else if (event.key === 'End') next = items[items.length - 1]

    if (next) {
      event.preventDefault()
      for (const el of items) el.tabIndex = el === next ? 0 : -1
      next.focus()
    }
  }

  return (
    <div
      {...props}
      ref={ref}
      role="toolbar"
      data-wii-toolbar=""
      className={cn('wii-toolbar', className)}
      onKeyDown={handleKeyDown}
    />
  )
}

function ToolbarButton({ className, ...props }: ButtonProps) {
  return <Button {...props} size={props.size ?? 'sm'} className={cn('wii-toolbar-btn', className)} />
}

function ToolbarSeparator({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} role="separator" aria-orientation="vertical" className={cn('wii-toolbar-sep', className)} />
}

export const Toolbar = {
  Root: ToolbarRoot,
  Button: ToolbarButton,
  Separator: ToolbarSeparator,
}
