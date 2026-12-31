import { useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type KeyValueEntry = {
  key: string
  label: ReactNode
  value: ReactNode
  copyText?: string
  mono?: boolean
}

export type KeyValueProps = ComponentPropsWithRef<'dl'> & {
  items: KeyValueEntry[]
  layout?: 'horizontal' | 'vertical'
  columns?: 1 | 2 | 3
  bordered?: boolean
}

export function KeyValue({
  items,
  layout = 'horizontal',
  columns = 1,
  bordered = false,
  className,
  ...props
}: KeyValueProps) {
  const text = useText()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const handleCopy = async (entryKey: string, value: string) => {
    try {
      await navigator.clipboard?.writeText(value)
      setCopiedKey(entryKey)
      window.setTimeout(() => {
        setCopiedKey(prev => (prev === entryKey ? null : prev))
      }, 1600)
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
  }

  return (
    <dl
      {...props}
      data-wii-key-value=""
      data-layout={layout}
      data-columns={columns}
      data-bordered={bordered ? '' : undefined}
      className={cn('wii-key-value', className)}
    >
      {items.map(item => (
        <div key={item.key} className="wii-key-value-row">
          <dt className="wii-key-value-label">{item.label}</dt>
          <dd className="wii-key-value-val" data-mono={item.mono ? '' : undefined}>
            <span className="wii-key-value-text">{item.value}</span>
            {item.copyText !== undefined && (
              <button
                type="button"
                className="wii-key-value-copy"
                aria-label={copiedKey === item.key ? text('copied') : text('copyNamed', item.key)}
                onClick={() => void handleCopy(item.key, item.copyText!)}
              >
                {copiedKey === item.key ? '✓' : text('copy')}
              </button>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
