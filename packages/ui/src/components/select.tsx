import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from 'react'
import { returnOverlayFocus } from './overlay-stack.js'
import { computeFloatingPosition, type FloatingPositionResult } from '@weimin96/wiui-interaction'
import { assignRef, cn } from './cn.js'
import { useLocale, useText } from './locale.js'
import { useOverlayManager, UIPortal } from './provider.js'

export type SelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type SelectProps = {
  id?: string
  name?: string
  options: SelectOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onBlur?: (event: FocusEvent<HTMLButtonElement>) => void
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  className?: string
  ref?: Ref<HTMLButtonElement>
}

export function Select({
  id,
  name,
  options,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  onBlur,
  placeholder,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-errormessage': ariaErrorMessage,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  className,
  ref,
}: SelectProps) {
  const text = useText()
  const { dir } = useLocale()
  const overlayManager = useOverlayManager()
  const resolvedPlaceholder = placeholder ?? text('selectPlaceholderShort')
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolledValue

  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [layerIndex, setLayerIndex] = useState(0)
  const [triggerWidth, setTriggerWidth] = useState(180)
  const [pos, setPos] = useState<FloatingPositionResult>({
    top: 8,
    left: 8,
    side: 'bottom',
    maxHeight: 280,
    transformOrigin: 'top left',
  })

  const overlayId = useId()
  const listId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const onValueChangeRef = useRef(onValueChange)
  useEffect(() => {
    onValueChangeRef.current = onValueChange
  }, [onValueChange])

  const selectedOption = options.find(o => o.value === value)

  const commitValue = useCallback(
    (nextVal: string) => {
      if (!isControlled) setUncontrolledValue(nextVal)
      onValueChangeRef.current?.(nextVal)
      setOpen(false)
      returnOverlayFocus(triggerRef.current)
    },
    [isControlled],
  )

  const openMenu = () => {
    if (disabled || readOnly) return
    const selectedIdx = options.findIndex(o => o.value === value && !o.disabled)
    const firstEnabled = options.findIndex(o => !o.disabled)
    setActiveIndex(selectedIdx !== -1 ? selectedIdx : Math.max(0, firstEnabled))
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    overlayManager.pushOverlay(overlayId)

    const update = () => {
      setLayerIndex(overlayManager.getOverlayIndex(overlayId))
      const anchor = triggerRef.current?.getBoundingClientRect()
      const list = listRef.current?.getBoundingClientRect()
      if (!anchor) return
      setTriggerWidth(Math.max(160, Math.round(anchor.width)))
      setPos(
        computeFloatingPosition(
          anchor,
          { width: Math.max(anchor.width, list?.width || 180), height: list?.height || 180 },
          { width: window.innerWidth, height: window.innerHeight },
          { preferredSide: 'bottom', align: 'start', sideOffset: 4, padding: 8, direction: dir },
        ),
      )
    }

    const raf = requestAnimationFrame(update)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    const onKeyDown = (event: KeyboardEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        returnOverlayFocus(triggerRef.current)
        return
      }
      const enabledIndices = options
        .map((o, i) => (o.disabled ? -1 : i))
        .filter(i => i !== -1)
      if (enabledIndices.length === 0) return

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex(prev => {
          const posIdx = enabledIndices.indexOf(prev)
          return enabledIndices[(posIdx + 1) % enabledIndices.length]!
        })
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex(prev => {
          const posIdx = enabledIndices.indexOf(prev)
          return enabledIndices[(posIdx - 1 + enabledIndices.length) % enabledIndices.length]!
        })
      } else if (event.key === 'Home') {
        event.preventDefault()
        setActiveIndex(enabledIndices[0]!)
      } else if (event.key === 'End') {
        event.preventDefault()
        setActiveIndex(enabledIndices[enabledIndices.length - 1]!)
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        setActiveIndex(curr => {
          const opt = options[curr]
          if (opt && !opt.disabled) commitValue(opt.value)
          return curr
        })
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!overlayManager.isTopOverlay(overlayId)) return
      const target = event.target as Node | null
      if (!target) return
      if (listRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }

    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      overlayManager.popOverlay(overlayId)
    }
  }, [overlayManager, open, overlayId, options, commitValue, dir])

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      openMenu()
    }
  }

  return (
    <>
      <button
        ref={node => {
          triggerRef.current = node
          assignRef(ref, node)
        }}
        id={id}
        name={name}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-errormessage={ariaErrorMessage}
        aria-invalid={invalid || ariaInvalid || undefined}
        aria-required={required || ariaRequired || undefined}
        aria-readonly={readOnly || undefined}
        disabled={disabled}
        data-wii-select=""
        data-invalid={invalid ? '' : undefined}
        className={cn('wii-select-trigger', className)}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onBlur={onBlur}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className={cn('wii-select-value', !selectedOption && 'wii-select-placeholder')}>
          {selectedOption ? selectedOption.label : resolvedPlaceholder}
        </span>
        <span className="wii-select-caret" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </span>
      </button>

      {open && (
        <UIPortal>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            data-wii-select-list=""
            data-side={pos.side}
            className="wii-select-list"
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              minWidth: `${triggerWidth}px`,
              maxHeight: `${pos.maxHeight}px`,
              transformOrigin: pos.transformOrigin,
              zIndex: 118 + layerIndex * 10,
            }}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value
              const isActive = idx === activeIndex
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={opt.disabled || undefined}
                  data-active={isActive ? '' : undefined}
                  data-selected={isSelected ? '' : undefined}
                  className="wii-select-option"
                  onMouseEnter={() => {
                    if (!opt.disabled) setActiveIndex(idx)
                  }}
                  onClick={() => {
                    if (!opt.disabled) commitValue(opt.value)
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && <span aria-hidden="true">✓</span>}
                </li>
              )
            })}
          </ul>
        </UIPortal>
      )}
    </>
  )
}
