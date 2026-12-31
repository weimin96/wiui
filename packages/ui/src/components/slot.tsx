import {
  cloneElement,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react'
import { assignRef, cn } from './cn.js'

export type SlotProps = HTMLAttributes<HTMLElement> & {
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

function mergeProps(slotProps: Record<string, unknown>, childProps: Record<string, unknown>): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...slotProps, ...childProps }

  for (const key of Object.keys(childProps)) {
    const slotVal = slotProps[key]
    const childVal = childProps[key]

    if (key === 'className') {
      merged.className = cn(
        typeof slotVal === 'string' ? slotVal : undefined,
        typeof childVal === 'string' ? childVal : undefined,
      )
    } else if (key === 'style') {
      merged.style = {
        ...(slotVal && typeof slotVal === 'object' ? (slotVal as Record<string, unknown>) : {}),
        ...(childVal && typeof childVal === 'object' ? (childVal as Record<string, unknown>) : {}),
      }
    } else if (/^on[A-Z]/.test(key) && typeof slotVal === 'function' && typeof childVal === 'function') {
      merged[key] = (...args: unknown[]) => {
        ;(slotVal as (...a: unknown[]) => void)(...args)
        const firstArg = args[0] as { defaultPrevented?: boolean } | undefined
        if (firstArg && firstArg.defaultPrevented) {
          return
        }
        ;(childVal as (...a: unknown[]) => void)(...args)
      }
    }
  }

  return merged
}

/**
 * Merges props, className, style, event handlers, and refs onto its single ReactElement child.
 * Enables `asChild` polymorphism for buttons, links, and triggers without extra wrapper DOM.
 */
export function Slot({ children, ref, ...slotProps }: SlotProps) {
  if (!isValidElement<Record<string, unknown>>(children)) {
    return null
  }
  const child = children as ReactElement<Record<string, unknown>> & { ref?: Ref<HTMLElement> }
  const childProps = child.props
  const childRef = (childProps.ref ?? child.ref) as Ref<HTMLElement> | undefined
  const merged = mergeProps(slotProps, childProps)
  merged.ref = (node: HTMLElement | null) => {
    assignRef(ref, node)
    assignRef(childRef, node)
  }
  return cloneElement(child, merged)
}
