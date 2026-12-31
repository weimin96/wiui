import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import { Dialog } from './dialog.js'
import { IconButton } from './icon-button.js'
import { cn } from './cn.js'
import { useLocale, useText } from './locale.js'

export type ImageGalleryItem = {
  id: string
  src?: string
  alt: string
  caption?: string
  width?: number
  height?: number
  /** Show a generation/loading placeholder instead of an image. */
  pending?: boolean
  /** Force the error state when a source is known to be unavailable. */
  error?: boolean
}

export type ImageGalleryProps = {
  items: ImageGalleryItem[]
  /** Desktop column count; narrow viewports cap at 2 then 1 column. */
  columns?: number
  gap?: number
  className?: string
  'aria-label'?: string
}

function ChevronIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'm12.2 4.8-5.2 5.2 5.2 5.2' : 'm7.8 4.8 5.2 5.2-5.2 5.2'}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function BrokenImageIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="m5.2 17 4.4-4.4 3 3 2.2-2.2 3.6 3.6M9 9.2h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function ImageGallery({
  items,
  columns = 3,
  gap = 12,
  className,
  'aria-label': ariaLabel,
}: ImageGalleryProps) {
  const text = useText()
  const { dir } = useLocale()
  const resolvedAriaLabel = ariaLabel ?? text('galleryLabel')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [errorIds, setErrorIds] = useState<Set<string>>(() => new Set())
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  const galleryable = useMemo(
    () => items.filter(item => Boolean(item.src) && !item.pending && !item.error && !errorIds.has(item.id)),
    [items, errorIds],
  )
  const active = activeId ? galleryable.find(item => item.id === activeId) : undefined
  const activeIndex = active ? galleryable.indexOf(active) : -1

  const open = (item: ImageGalleryItem, event: MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = event.currentTarget
    setActiveId(item.id)
  }

  const close = () => {
    setActiveId(null)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }

  const step = (delta: number) => {
    if (activeIndex < 0 || galleryable.length === 0) return
    const next = galleryable[(activeIndex + delta + galleryable.length) % galleryable.length]
    if (next) setActiveId(next.id)
  }

  useEffect(() => {
    if (!activeId) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (activeIndex < 0 || galleryable.length === 0) return
      event.preventDefault()
      const delta = (event.key === 'ArrowRight' ? 1 : -1) * (dir === 'rtl' ? -1 : 1)
      const next = galleryable[(activeIndex + delta + galleryable.length) % galleryable.length]
      if (next) setActiveId(next.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeId, activeIndex, galleryable, dir])

  return (
    <>
      <div
        data-wii-image-gallery=""
        className={cn('wii-image-gallery', className)}
        aria-label={resolvedAriaLabel}
        role="group"
        style={
          {
            '--wii-gallery-columns': Math.max(1, Math.min(6, Math.round(columns))),
            '--wii-gallery-gap': `${Math.max(0, gap)}px`,
          } as CSSProperties
        }
      >
        {items.map(item => {
          const failed = item.error || errorIds.has(item.id)
          const pending = Boolean(item.pending) && !failed
          const aspect =
            item.width && item.height ? { aspectRatio: `${item.width} / ${item.height}` } : undefined
          if (pending || failed || !item.src) {
            return (
              <div
                key={item.id}
                className="wii-image-gallery-item wii-image-gallery-placeholder"
                data-kind={pending ? 'pending' : 'error'}
                style={aspect}
                role="img"
                aria-label={pending ? text('imageGenerating', item.alt) : text('imageFailed', item.alt)}
              >
                {pending ? (
                  <>
                    <span className="wii-image-gallery-shimmer" aria-hidden="true" />
                    <span className="wii-image-gallery-placeholder-status">
                      <span className="wii-image-gallery-spinner" aria-hidden="true" />
                      {text('generating')}
                    </span>
                  </>
                ) : (
                  <span className="wii-image-gallery-placeholder-status">
                    <BrokenImageIcon />
                    {text('imageLoadFailed')}
                  </span>
                )}
              </div>
            )
          }
          return (
            <button
              key={item.id}
              type="button"
              className="wii-image-gallery-item wii-image-gallery-trigger"
              aria-label={text('viewImage', item.caption ?? item.alt)}
              title={item.caption ?? item.alt}
              style={aspect}
              onClick={event => open(item, event)}
            >
              <img
                src={item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                loading="lazy"
                decoding="async"
                onError={() => {
                  setErrorIds(prev => {
                    if (prev.has(item.id)) return prev
                    const next = new Set(prev)
                    next.add(item.id)
                    return next
                  })
                }}
              />
              {item.caption && (
                <span className="wii-image-gallery-caption" aria-hidden="true">
                  {item.caption}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <Dialog.Root
        open={Boolean(active)}
        onOpenChange={next => {
          if (!next) close()
        }}
      >
        <Dialog.Content className="wii-image-gallery-lightbox">
          {active && (
            <>
              <div className="wii-image-gallery-close">
                <Dialog.Close>
                  <IconButton variant="secondary" size="sm" aria-label={text('closePreview')}>
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </IconButton>
                </Dialog.Close>
              </div>
              <Dialog.Header className="wii-sr-only">
                <Dialog.Title>{active.alt}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body className="wii-image-gallery-lightbox-body">
                <figure className="wii-image-gallery-figure">
                  <img
                    className="wii-image-gallery-lightbox-img"
                    src={active.src}
                    alt={active.alt}
                    onError={() => {
                      setErrorIds(prev => new Set(prev).add(active.id))
                      close()
                    }}
                  />
                  {(active.caption || galleryable.length > 1) && (
                    <figcaption className="wii-image-gallery-lightbox-caption">
                      <span>{active.caption ?? active.alt}</span>
                      {galleryable.length > 1 && (
                        <span className="wii-image-gallery-counter" aria-live="polite">
                          {activeIndex + 1} / {galleryable.length}
                        </span>
                      )}
                    </figcaption>
                  )}
                </figure>
                {galleryable.length > 1 && (
                  <>
                    <IconButton
                      size="lg"
                      variant="secondary"
                      className="wii-image-gallery-nav wii-image-gallery-nav-prev"
                      aria-label={text('previousImage')}
                      onClick={() => step(-1)}
                    >
                      <ChevronIcon direction="left" />
                    </IconButton>
                    <IconButton
                      size="lg"
                      variant="secondary"
                      className="wii-image-gallery-nav wii-image-gallery-nav-next"
                      aria-label={text('nextImage')}
                      onClick={() => step(1)}
                    >
                      <ChevronIcon direction="right" />
                    </IconButton>
                  </>
                )}
              </Dialog.Body>
            </>
          )}
        </Dialog.Content>
      </Dialog.Root>
    </>
  )
}
