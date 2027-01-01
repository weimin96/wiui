import type { ComponentPropsWithRef, ReactNode } from 'react'
import { useClipboardCopy } from './clipboard-copy.js'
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

function KeyValueCopy({ entryKey, value }: { entryKey: string; value: string }) {
  const text = useText()
  const { state, pending, copy } = useClipboardCopy()
  const label = state === 'copied' ? text('copied') : state === 'error' ? text('copyFailed') : text('copyNamed', entryKey)
  return (
    <>
      <button type="button" className="wii-key-value-copy" aria-label={label}
        aria-busy={pending || undefined} aria-disabled={pending || undefined}
        onClick={() => void copy({ value })}
      >
        {state === 'copied' ? '✓' : state === 'error' ? text('copyFailed') : text('copy')}
      </button>
      <span className="wii-sr-only" role="status" aria-live="polite">
        {state === 'copied' ? text('copiedToast') : state === 'error' ? text('copyFailedToast') : ''}
      </span>
    </>
  )
}

export function KeyValue({
  items,
  layout = 'horizontal',
  columns = 1,
  bordered = false,
  className,
  ...props
}: KeyValueProps) {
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
              <KeyValueCopy entryKey={item.key} value={item.copyText} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
