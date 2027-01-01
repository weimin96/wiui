import type { ComponentPropsWithRef } from 'react'
import { cn } from './cn.js'
import type { InputShape, InputSize } from './input.js'

/**
 * Native HTML select with WiUI field styling. Browser keyboard handling,
 * constraint validation, form reset, option groups and multiple selection
 * remain native; no change-event emulation or popup state is introduced.
 */
export type NativeSelectProps = Omit<ComponentPropsWithRef<'select'>, 'size'> & {
  /** Visual control size, or a native numeric select size (visible rows). */
  size?: InputSize | number
  shape?: InputShape
  invalid?: boolean
}

export function NativeSelect({
  size = 'md',
  shape,
  invalid = false,
  className,
  disabled,
  'aria-invalid': ariaInvalid,
  ...props
}: NativeSelectProps) {
  const nativeSize = typeof size === 'number' ? size : undefined
  const controlSize = typeof size === 'number' ? 'md' : size
  const invalidAttribute = invalid ? true : ariaInvalid
  const markedInvalid =
    invalidAttribute === true ||
    (typeof invalidAttribute === 'string' && invalidAttribute !== 'false')

  return (
    <select
      {...props}
      size={nativeSize}
      disabled={disabled}
      aria-invalid={invalidAttribute}
      data-wii-native-select=""
      data-size={controlSize}
      data-shape={shape}
      data-disabled={disabled ? '' : undefined}
      data-invalid={markedInvalid ? '' : undefined}
      className={cn('wii-input wii-native-select', className)}
    />
  )
}
