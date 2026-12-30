import {
  useEffect,
  useId,
  useRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { assignRef, cn } from './cn.js'
import { useUIOptions } from './provider.js'

export type GlassSurfaceVariant = 'clear' | 'regular' | 'prominent'

export type GlassSurfaceProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
  children: ReactNode
  /** Visual intensity preset; explicit blur/saturation/refraction props override it. */
  variant?: GlassSurfaceVariant
  radius?: number
  padding?: string | number
  /** Displacement strength for the liquid edge refraction. */
  refraction?: number
  /** Backdrop blur radius in CSS pixels. */
  blur?: number
  /** Backdrop saturation percentage. */
  saturation?: number
  /** Red/blue channel separation at the refracting edges. */
  aberration?: number
  /** Pointer-following specular highlight and gentle elastic translation. */
  interactive?: boolean
  /** Maximum elastic translation in pixels while hovering. */
  elasticity?: number
}

const VARIANT_PRESETS: Record<GlassSurfaceVariant, { blur: number; saturation: number; refraction: number }> = {
  clear: { blur: 8, saturation: 145, refraction: 18 },
  regular: { blur: 14, saturation: 165, refraction: 26 },
  prominent: { blur: 22, saturation: 190, refraction: 34 },
}

// A normalized displacement map: centre is neutral (128,128,128) while the four edges
// ramp red/blue channels to (0/255) so only the perimeter refracts.
const DISPLACEMENT_MAP = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">` +
    `<defs>` +
    `<linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="rgb(0,128,128)"/><stop offset="1" stop-color="rgb(128,128,128)"/></linearGradient>` +
    `<linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="rgb(128,128,128)"/><stop offset="1" stop-color="rgb(255,128,128)"/></linearGradient>` +
    `<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(128,0,128)"/><stop offset="1" stop-color="rgb(128,128,128)"/></linearGradient>` +
    `<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(128,128,128)"/><stop offset="1" stop-color="rgb(128,128,255)"/></linearGradient>` +
    `</defs>` +
    `<rect width="128" height="128" fill="rgb(128,128,128)"/>` +
    `<rect width="34" height="128" fill="url(#l)"/>` +
    `<rect x="94" width="34" height="128" fill="url(#r)"/>` +
    `<rect width="128" height="34" fill="url(#t)" style="mix-blend-mode:screen"/>` +
    `<rect y="94" width="128" height="34" fill="url(#b)" style="mix-blend-mode:screen"/>` +
    `</svg>`,
)}`

export function GlassSurface({
  children,
  variant = 'regular',
  radius = 24,
  padding = '20px 24px',
  refraction,
  blur,
  saturation,
  aberration = 1.6,
  interactive = true,
  elasticity = 0.22,
  className,
  style,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  onPointerCancel,
  ref,
  ...props
}: GlassSurfaceProps) {
  const generatedId = useId()
  const filterId = `wii-glass-${generatedId.replace(/[^a-zA-Z0-9_-]/g, '') || 'filter'}`
  const hostRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const pendingRef = useRef<{ px: number; py: number; tx: number; ty: number } | null>(null)
  const { motion } = useUIOptions()

  const preset = VARIANT_PRESETS[variant] ?? VARIANT_PRESETS.regular
  const effectiveBlur = blur ?? preset.blur
  const effectiveSaturation = saturation ?? preset.saturation
  const effectiveRefraction = Math.max(0, refraction ?? preset.refraction)
  const effectiveAberration = Math.max(0, aberration)
  const gScale = Math.max(0, effectiveRefraction - effectiveAberration)
  const bScale = Math.max(0, effectiveRefraction - effectiveAberration * 2)

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const prefersReduced = () =>
    motion === 'reduced' ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const applyPending = () => {
    rafRef.current = null
    const host = hostRef.current
    const next = pendingRef.current
    if (!host || !next) return
    host.style.setProperty('--wii-glass-px', `${next.px.toFixed(2)}%`)
    host.style.setProperty('--wii-glass-py', `${next.py.toFixed(2)}%`)
    host.style.setProperty('--wii-glass-tx', `${next.tx.toFixed(2)}px`)
    host.style.setProperty('--wii-glass-ty', `${next.ty.toFixed(2)}px`)
  }

  const resetPointer = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    pendingRef.current = null
    const host = hostRef.current
    if (!host) return
    host.style.setProperty('--wii-glass-px', '50%')
    host.style.setProperty('--wii-glass-py', '0%')
    host.style.setProperty('--wii-glass-tx', '0px')
    host.style.setProperty('--wii-glass-ty', '0px')
  }

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    onPointerEnter?.(event)
    if (!interactive || prefersReduced() || event.pointerType === 'touch') return
    hostRef.current?.style.setProperty('--wii-glass-scale', '1.01')
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (!interactive || event.pointerType === 'touch') return
    const host = hostRef.current
    if (!host) return
    const rect = host.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    const ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    const reduced = prefersReduced()
    const maxShift = Math.max(0, elasticity) * 18
    pendingRef.current = {
      px: nx * 100,
      py: ny * 100,
      tx: reduced ? 0 : (nx - 0.5) * 2 * maxShift,
      ty: reduced ? 0 : (ny - 0.5) * 2 * maxShift,
    }
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(applyPending)
  }

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event)
    resetPointer()
    hostRef.current?.style.setProperty('--wii-glass-scale', '1')
  }

  return (
    <div
      {...props}
      ref={node => {
        hostRef.current = node
        assignRef(ref, node)
      }}
      data-wii-glass-surface=""
      data-variant={variant}
      data-interactive={interactive ? '' : undefined}
      className={cn('wii-glass-surface', className)}
      style={
        {
          '--wii-glass-radius': `${radius}px`,
          '--wii-glass-padding': typeof padding === 'number' ? `${padding}px` : padding,
          '--wii-glass-blur': `${effectiveBlur}px`,
          '--wii-glass-sat': `${effectiveSaturation}%`,
          '--wii-glass-aberration': effectiveAberration,
          '--wii-glass-filter': `url(#${filterId})`,
          ...style,
        } as CSSProperties
      }
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={event => {
        onPointerCancel?.(event)
        resetPointer()
      }}
    >
      <svg className="wii-glass-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage
              href={DISPLACEMENT_MAP}
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="MAP"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="MAP"
              scale={effectiveRefraction}
              xChannelSelector="R"
              yChannelSelector="B"
              result="R_DISP"
            />
            <feColorMatrix
              in="R_DISP"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="R_CH"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="MAP"
              scale={gScale}
              xChannelSelector="R"
              yChannelSelector="B"
              result="G_DISP"
            />
            <feColorMatrix
              in="G_DISP"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="G_CH"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="MAP"
              scale={bScale}
              xChannelSelector="R"
              yChannelSelector="B"
              result="B_DISP"
            />
            <feColorMatrix
              in="B_DISP"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="B_CH"
            />
            <feBlend in="G_CH" in2="B_CH" mode="screen" result="GB_CH" />
            <feBlend in="R_CH" in2="GB_CH" mode="screen" result="RGB_CH" />
          </filter>
        </defs>
      </svg>
      <span className="wii-glass-warp" aria-hidden="true" />
      <span className="wii-glass-edge" aria-hidden="true" />
      <div className="wii-glass-body">{children}</div>
    </div>
  )
}
