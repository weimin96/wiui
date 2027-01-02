import {
  type ComponentPropsWithRef,
  type MouseEvent,
  type ReactNode,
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

type CardHeaderProps = CardSectionProps & {
  /** 独立内边距；显式设置优先，柔和背景默认中号、紧凑时默认小号。 */
  padding?: CardSpacing
  /** 紧凑模式缩小标题间距，柔和背景默认使用小号内边距；不缩小文字或操作按钮。 */
  density?: 'default' | 'compact'
  /** 标题与操作区沿纵轴居中或顶端对齐。 */
  align?: 'start' | 'center'
}

function CardHeader({
  appearance,
  density,
  align,
  padding = appearance === 'subtle' ? (density === 'compact' ? 'sm' : 'md') : undefined,
  divider = false,
  className,
  ...props
}: CardHeaderProps) {
  return <div {...props} data-wii-card-header=""
    data-appearance={appearance} data-padding={padding}
    data-density={density} data-align={align}
    data-divider={divider ? '' : undefined} className={cn('wii-card-header', className)}
  />
}

type CardHeadingProps = ComponentPropsWithRef<'div'> & {
  /** 标题前的装饰图标；可读名称由 Card.Title 提供。 */
  leading?: ReactNode
}

function CardHeading({ leading, children, className, ...props }: CardHeadingProps) {
  return (
    <div {...props} data-wii-card-heading="" className={cn('wii-card-heading', className)}>
      {leading != null && <span aria-hidden="true" className="wii-card-leading">{leading}</span>}
      <div className="wii-card-heading-text">{children}</div>
    </div>
  )
}

type CardTitleProps = ComponentPropsWithRef<'h3'> & {
  /** 匹配页面层级的原生标题标签，默认为 h3。 */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  /** 仅显示单行文字，超宽部分以省略号代替。 */
  truncate?: boolean
}

function CardTitle({ as: Heading = 'h3', truncate, className, ...props }: CardTitleProps) {
  return <Heading {...props} data-wii-card-title="" data-truncate={truncate || undefined} className={cn('wii-card-title', className)} />
}

function CardDescription({ truncate, className, ...props }: ComponentPropsWithRef<'p'> & Pick<CardTitleProps, 'truncate'>) {
  return <p {...props} data-wii-card-description="" data-truncate={truncate || undefined} className={cn('wii-card-description', className)} />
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
  Heading: CardHeading,
  Title: CardTitle,
  Description: CardDescription,
  Actions: CardActions,
  Content: CardContent,
  Footer: CardFooter,
  PrimaryAction: CardPrimaryAction,
}
