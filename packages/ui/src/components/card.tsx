import {
  type ComponentPropsWithRef,
  type MouseEvent,
} from 'react'
import { cn } from './cn.js'

type CardSpacing = 'none' | 'sm' | 'md' | 'lg'

export type CardRootProps = ComponentPropsWithRef<'article'> & {
  /** Plain removes the resting surface; selection and error states remain visible. */
  variant?: 'default' | 'plain' | 'outline'
  padding?: CardSpacing
  gap?: CardSpacing
  interactive?: boolean
  selected?: boolean
  status?: 'default' | 'loading' | 'error'
}

function CardRoot({
  variant,
  padding,
  gap,
  interactive = false,
  selected = false,
  status = 'default',
  className,
  ...props
}: CardRootProps) {
  return (
    <article
      {...props}
      data-wii-card=""
      data-variant={variant}
      data-padding={padding}
      data-gap={gap}
      data-interactive={interactive ? '' : undefined}
      data-selected={selected ? '' : undefined}
      data-status={status}
      className={cn('wii-card', className)}
    />
  )
}

export type CardSectionProps = ComponentPropsWithRef<'div'> & {
  appearance?: 'default' | 'subtle'
  padding?: CardSpacing
  /** Draw a separating rule on the content-facing edge. */
  divider?: boolean
}

function CardHeader({
  appearance,
  padding = appearance === 'subtle' ? 'md' : undefined,
  divider = false,
  className,
  ...props
}: CardSectionProps) {
  return <div {...props} data-wii-card-header=""
    data-appearance={appearance} data-padding={padding}
    data-divider={divider ? '' : undefined} className={cn('wii-card-header', className)}
  />
}

function CardTitle({ className, ...props }: ComponentPropsWithRef<'h3'>) {
  return <h3 {...props} data-wii-card-title="" className={cn('wii-card-title', className)} />
}

function CardActions({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return (
    <div
      {...props}
      data-wii-card-actions=""
      data-card-interactive-exclude=""
      className={cn('wii-card-actions', className)}
    />
  )
}

function CardContent({ className, ...props }: ComponentPropsWithRef<'div'>) {
  return <div {...props} data-wii-card-content="" className={cn('wii-card-content', className)} />
}

function CardFooter({
  appearance,
  padding = appearance === 'subtle' ? 'md' : undefined,
  divider = false,
  className,
  ...props
}: CardSectionProps) {
  return <div {...props} data-wii-card-footer=""
    data-appearance={appearance} data-padding={padding}
    data-divider={divider ? '' : undefined} className={cn('wii-card-footer', className)}
  />
}

export type CardPrimaryActionProps = ComponentPropsWithRef<'button'>

function CardPrimaryAction({
  type = 'button',
  className,
  onClick,
  ...props
}: CardPrimaryActionProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const selection = typeof window !== 'undefined' ? window.getSelection() : null
    if (selection && selection.toString().length > 0) {
      const cardEl = event.currentTarget.closest('[data-wii-card]')
      const insideCard =
        cardEl &&
        ((selection.anchorNode && cardEl.contains(selection.anchorNode)) ||
          (selection.focusNode && cardEl.contains(selection.focusNode)))
      if (insideCard) {
        event.preventDefault()
        return
      }
    }
    onClick?.(event)
  }

  return (
    <button
      {...props}
      type={type}
      data-wii-card-primary=""
      className={cn('wii-card-primary', className)}
      onClick={handleClick}
    />
  )
}

export const Card = {
  Root: CardRoot,
  Header: CardHeader,
  Title: CardTitle,
  Actions: CardActions,
  Content: CardContent,
  Footer: CardFooter,
  PrimaryAction: CardPrimaryAction,
}
