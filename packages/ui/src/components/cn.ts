export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function assignRef<T>(ref: unknown, value: T | null): void {
  if (typeof ref === 'function') {
    ;(ref as (val: T | null) => void)(value)
  } else if (ref && typeof ref === 'object' && 'current' in ref) {
    ;(ref as { current: T | null }).current = value
  }
}
