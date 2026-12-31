import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { useModifierKey } from './modifier-key.js'

export type RevealValueProps = Omit<ComponentPropsWithRef<'button'>, 'children' | 'type'> & {
  /** Formatted value shown by default. */
  value: ReactNode
  /** Underlying/raw value revealed while Option (Alt) is held or when pinned by click. */
  detail: ReactNode
  /** Optional accessible label prefix. */
  label?: string
}

export function RevealValue({
  value,
  detail,
  label,
  className,
  onClick,
  onKeyDown,
  ...props
}: RevealValueProps) {
  const text = useText()
  const altHeld = useModifierKey('alt')
  const [pinned, setPinned] = useState(false)
  const revealed = altHeld || pinned

  return (
    <button
      {...props}
      type="button"
      className={cn('wii-reveal-value', className)}
      data-revealed={revealed ? 'true' : 'false'}
      data-pinned={pinned ? '' : undefined}
      aria-pressed={pinned}
      onClick={event => {
        onClick?.(event)
        if (!event.defaultPrevented) setPinned(current => !current)
      }}
      onKeyDown={onKeyDown}
    >
      {label && <span className="wii-sr-only">{text('inlineLabel', label)}</span>}
      <span className="wii-reveal-value-content">{revealed ? detail : value}</span>
    </button>
  )
}
