import {
  useRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithRef,
  type CompositionEvent,
  type Ref,
} from 'react'
import { assignRef, cn } from './cn.js'

export type MaskedInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'size'
> & {
  /** Pattern string: `9` = digit, `a` = letter, `*` = alphanumeric; other characters are literal separators. */
  mask: string
  value?: string
  defaultValue?: string
  onValueChange?: (masked: string, raw: string) => void
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

function isToken(char: string): boolean {
  return char === '9' || char === 'a' || char === '*'
}

function matchesToken(token: string, char: string): boolean {
  if (token === '9') return /\d/.test(char)
  if (token === 'a') return /[a-zA-Z]/.test(char)
  if (token === '*') return /[a-zA-Z0-9]/.test(char)
  return false
}

function extractRaw(input: string, mask: string): string {
  const tokens: string[] = []
  for (const ch of mask) {
    if (isToken(ch)) tokens.push(ch)
  }
  let raw = ''
  let tokenIdx = 0
  for (const ch of input) {
    if (tokenIdx >= tokens.length) break
    if (matchesToken(tokens[tokenIdx]!, ch)) {
      raw += ch
      tokenIdx += 1
    }
  }
  return raw
}

function applyMask(input: string, mask: string): { masked: string; raw: string } {
  const raw = extractRaw(input, mask)
  if (!raw) return { masked: '', raw: '' }
  let masked = ''
  let rawIdx = 0
  for (let i = 0; i < mask.length && rawIdx < raw.length; i += 1) {
    const maskChar = mask[i]!
    if (isToken(maskChar)) {
      masked += raw[rawIdx]!
      rawIdx += 1
    } else {
      masked += maskChar
    }
  }
  return { masked, raw }
}

export function MaskedInput({
  mask,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  invalid = false,
  disabled = false,
  readOnly = false,
  required = false,
  className,
  onCompositionStart,
  onCompositionEnd,
  ref,
  ...props
}: MaskedInputProps) {
  const composingRef = useRef(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uncontrolled, setUncontrolled] = useState(() => applyMask(defaultValue, mask).masked)
  const isControlled = controlledValue !== undefined
  const displayValue = isControlled ? applyMask(controlledValue, mask).masked : uncontrolled

  const commitInput = (nextRawInput: string) => {
    if (readOnly) return
    const { masked, raw } = applyMask(nextRawInput, mask)
    if (!isControlled) setUncontrolled(masked)
    onValueChange?.(masked, raw)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (composingRef.current) {
      if (!isControlled) setUncontrolled(event.target.value)
      return
    }
    commitInput(event.target.value)
  }

  const handleCompositionStart = (event: CompositionEvent<HTMLInputElement>) => {
    composingRef.current = true
    onCompositionStart?.(event)
  }

  const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    composingRef.current = false
    onCompositionEnd?.(event)
    commitInput(event.currentTarget.value)
  }

  return (
    <input
      {...props}
      ref={node => {
        inputRef.current = node
        assignRef(ref, node)
      }}
      type="text"
      value={displayValue}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      aria-invalid={invalid || props['aria-invalid'] || undefined}
      aria-required={required || props['aria-required'] || undefined}
      data-wii-masked-input=""
      data-invalid={invalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn('wii-input', className)}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
    />
  )
}
