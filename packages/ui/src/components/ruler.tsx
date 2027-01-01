import { useMemo, type HTMLAttributes } from 'react'
import { cn } from './cn.js'

export interface RulerProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical'
  length?: number
  step?: number
  zoom?: number
  origin?: number
  cursorPosition?: number
  unit?: string
}

export function Ruler({
  orientation = 'horizontal',
  length = 400,
  step = 50,
  zoom = 1,
  origin = 0,
  cursorPosition,
  unit = 'px',
  className,
  ...rest
}: RulerProps) {
  const ticks = useMemo(() => {
    const safeZoom = Math.max(0.1, zoom)
    const safeStep = Math.max(10, step)
    const list: Array<{ pos: number; label: string; major: boolean }> = []
    const minorStep = safeStep / 5
    for (let px = 0; px <= length; px += minorStep * safeZoom) {
      const worldVal = Math.round(origin + px / safeZoom)
      const isMajor = Math.abs(worldVal % safeStep) < 1
      list.push({
        pos: Math.round(px * 10) / 10,
        label: isMajor ? `${worldVal}` : '',
        major: isMajor,
      })
    }
    return list
  }, [length, origin, step, zoom])

  const isHorizontal = orientation === 'horizontal'
  const width = isHorizontal ? length : 24
  const height = isHorizontal ? 24 : length

  return (
    <div
      className={cn('wii-ruler', className)}
      data-orientation={orientation}
      role="img"
      aria-label={`${orientation} ruler (${unit})`}
      {...rest}
    >
      <svg className="wii-ruler-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {ticks.map((tick, i) =>
          isHorizontal ? (
            <g key={i}>
              <line
                x1={tick.pos}
                y1={tick.major ? 4 : 14}
                x2={tick.pos}
                y2={24}
                className="wii-ruler-tick"
              />
              {tick.major && (
                <text x={tick.pos + 3} y={12} className="wii-ruler-label">
                  {tick.label}
                </text>
              )}
            </g>
          ) : (
            <g key={i}>
              <line
                x1={tick.major ? 4 : 14}
                y1={tick.pos}
                x2={24}
                y2={tick.pos}
                className="wii-ruler-tick"
              />
              {tick.major && (
                <text x={2} y={tick.pos + 10} className="wii-ruler-label">
                  {tick.label}
                </text>
              )}
            </g>
          ),
        )}
        {cursorPosition !== undefined && (
          <line
            className="wii-ruler-cursor"
            x1={isHorizontal ? cursorPosition : 0}
            y1={isHorizontal ? 0 : cursorPosition}
            x2={isHorizontal ? cursorPosition : 24}
            y2={isHorizontal ? 24 : cursorPosition}
          />
        )}
      </svg>
    </div>
  )
}
