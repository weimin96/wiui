import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type CSSProperties,
} from 'react'
import { cn } from './cn.js'

export type SpaceScale = 'xs' | 'sm' | 'md' | 'lg'

export type StackProps = ComponentPropsWithRef<'div'> & {
  direction?: 'vertical' | 'horizontal'
  gap?: SpaceScale
  align?: CSSProperties['alignItems']
  justify?: CSSProperties['justifyContent']
  wrap?: boolean
}

export function Stack({
  direction = 'vertical',
  gap = 'md',
  align,
  justify,
  wrap = false,
  className,
  style,
  ...props
}: StackProps) {
  return (
    <div
      {...props}
      data-wii-stack=""
      data-direction={direction}
      data-gap={gap}
      className={cn('wii-stack', className)}
      style={{
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : undefined,
        ...style,
      }}
    />
  )
}

export type GridProps = ComponentPropsWithRef<'div'> & {
  columns?: number
  minItemWidth?: number | string
  gap?: SpaceScale
}

export function Grid({
  columns,
  minItemWidth,
  gap = 'md',
  className,
  style,
  ...props
}: GridProps) {
  const gridTemplateColumns = minItemWidth
    ? `repeat(auto-fit, minmax(${typeof minItemWidth === 'number' ? `${minItemWidth}px` : minItemWidth}, 1fr))`
    : columns
      ? `repeat(${columns}, minmax(0, 1fr))`
      : undefined

  return (
    <div
      {...props}
      data-wii-grid=""
      data-gap={gap}
      className={cn('wii-grid', className)}
      style={{ gridTemplateColumns, ...style }}
    />
  )
}

export type SeparatorProps = ComponentPropsWithRef<'div'> & {
  orientation?: 'horizontal' | 'vertical'
  decorative?: boolean
}

export function Separator({
  orientation = 'horizontal',
  decorative = false,
  className,
  ...props
}: SeparatorProps) {
  return (
    <div
      {...props}
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      data-wii-separator=""
      data-orientation={orientation}
      className={cn('wii-separator', className)}
    />
  )
}

export type ScrollAreaProps = ComponentPropsWithRef<'div'> & {
  maxHeight?: number | string
}

export function ScrollArea({
  maxHeight = 280,
  className,
  style,
  children,
  onScroll,
  ...props
}: ScrollAreaProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [hasTop, setHasTop] = useState(false)
  const [hasBottom, setHasBottom] = useState(false)

  const syncShadows = () => {
    const el = ref.current
    if (!el) return
    setHasTop(el.scrollTop > 2)
    setHasBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 2)
  }

  useEffect(() => {
    const raf = requestAnimationFrame(syncShadows)
    return () => cancelAnimationFrame(raf)
  }, [children])

  return (
    <div
      {...props}
      ref={ref}
      data-wii-scroll-area=""
      data-scroll-top={hasTop ? '' : undefined}
      data-scroll-bottom={hasBottom ? '' : undefined}
      className={cn('wii-scroll-area', className)}
      style={{
        maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
        ...style,
      }}
      onScroll={e => {
        syncShadows()
        onScroll?.(e)
      }}
    >
      {children}
    </div>
  )
}
