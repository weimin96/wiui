import type { ComponentPropsWithRef, CSSProperties } from 'react'
import { cn } from './cn.js'

export type BentoGridProps = ComponentPropsWithRef<'div'> & {
  columns?: number
  gap?: number
  rowHeight?: number | string
  dense?: boolean
}

export type BentoGridItemProps = ComponentPropsWithRef<'div'> & {
  span?: 1 | 2 | 3 | 4 | 'full'
  rowSpan?: 1 | 2 | 3 | 'auto'
  featured?: boolean
}

function BentoGridRoot({
  columns = 4,
  gap = 14,
  rowHeight = 140,
  dense = false,
  className,
  style,
  ...props
}: BentoGridProps) {
  return (
    <div
      {...props}
      data-wii-bento-grid=""
      data-dense={dense ? '' : undefined}
      className={cn('wii-bento-grid', className)}
      style={
        {
          '--wii-bento-columns': Math.max(1, Math.min(6, Math.round(columns))),
          '--wii-bento-gap': `${Math.max(0, gap)}px`,
          '--wii-bento-row-height': typeof rowHeight === 'number' ? `${rowHeight}px` : rowHeight,
          ...style,
        } as CSSProperties
      }
    />
  )
}

function BentoGridItem({
  span = 1,
  rowSpan = 'auto',
  featured = false,
  className,
  ...props
}: BentoGridItemProps) {
  return (
    <div
      {...props}
      data-wii-bento-item=""
      data-span={span === 'full' ? 'full' : String(span)}
      data-row-span={String(rowSpan)}
      data-featured={featured ? '' : undefined}
      className={cn('wii-bento-item', className)}
    />
  )
}

export const BentoGrid = {
  Root: BentoGridRoot,
  Item: BentoGridItem,
}
