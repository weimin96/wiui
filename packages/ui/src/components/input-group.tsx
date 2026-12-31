import { type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'

export type InputGroupRootProps = ComponentPropsWithRef<'div'> & {
  size?: 'sm' | 'md' | 'lg'
  invalid?: boolean
  disabled?: boolean
}

function InputGroupRoot({
  size = 'md',
  invalid = false,
  disabled = false,
  className,
  children,
  ...props
}: InputGroupRootProps) {
  return (
    <div
      {...props}
      role="group"
      data-wii-input-group=""
      data-size={size}
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-input-group', className)}
    >
      {children}
    </div>
  )
}

export type InputGroupAddonProps = ComponentPropsWithRef<'span'> & {
  children?: ReactNode
}

function InputGroupAddon({ className, children, ...props }: InputGroupAddonProps) {
  return (
    <span {...props} data-wii-input-addon="" className={cn('wii-input-group-addon', className)}>
      {children}
    </span>
  )
}

export type InputGroupControlProps = ComponentPropsWithRef<'div'> & {
  children?: ReactNode
}

function InputGroupControl({ className, children, ...props }: InputGroupControlProps) {
  return (
    <div {...props} data-wii-input-control="" className={cn('wii-input-group-control', className)}>
      {children}
    </div>
  )
}

export const InputGroup = {
  Root: InputGroupRoot,
  Addon: InputGroupAddon,
  Control: InputGroupControl,
}
