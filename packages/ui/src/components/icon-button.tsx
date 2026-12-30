import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'

export type IconButtonProps = Omit<ButtonProps, 'aria-label'> & {
  'aria-label': string
}

export function IconButton({
  variant = 'ghost',
  size = 'md',
  className,
  ...props
}: IconButtonProps) {
  return (
    <Button
      {...props}
      variant={variant}
      size={size}
      data-wii-icon-button=""
      className={cn('wii-icon-button', className)}
    />
  )
}
