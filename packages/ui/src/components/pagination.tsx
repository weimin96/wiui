import { useLocale, useText } from './locale.js'
import { useState, type KeyboardEvent } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { NativeSelect } from './native-select.js'

export type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  /** Total item count; when provided, displays "共 N 条". */
  total?: number
  /** Current page size (used alongside pageSizeOptions & onPageSizeChange). */
  pageSize?: number
  pageSizeOptions?: number[]
  onPageSizeChange?: (pageSize: number) => void
  /** Number of sibling page buttons shown around the current page (default 1). */
  siblingCount?: number
  /** Show quick page-number jump input. */
  showQuickJumper?: boolean
  /** Show compact "page / totalPages" layout instead of numbered page buttons. */
  compact?: boolean
  ariaLabel?: string
  className?: string
}

function buildPageRange(current: number, total: number, siblingCount: number): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (total <= 5 + siblingCount * 2) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const leftSibling = Math.max(2, current - siblingCount)
  const rightSibling = Math.min(total - 1, current + siblingCount)
  const showLeftDots = leftSibling > 2
  const showRightDots = rightSibling < total - 1

  const result: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1]
  if (showLeftDots) result.push('ellipsis-left')
  else {
    for (let i = 2; i < leftSibling; i += 1) result.push(i)
  }
  for (let i = leftSibling; i <= rightSibling; i += 1) result.push(i)
  if (showRightDots) result.push('ellipsis-right')
  else {
    for (let i = rightSibling + 1; i < total; i += 1) result.push(i)
  }
  result.push(total)
  return result
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  total,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  siblingCount = 1,
  showQuickJumper = false,
  compact = false,
  ariaLabel: customAriaLabel,
  className,
}: PaginationProps) {
  const text = useText()
  const ariaLabel = customAriaLabel ?? text('pagination')
  const { messages } = useLocale()
  const safeTotal = Math.max(1, totalPages)
  const current = Math.max(1, Math.min(safeTotal, page))
  const [jumpInput, setJumpInput] = useState('')

  const items = buildPageRange(current, safeTotal, siblingCount)

  const commitJump = () => {
    const parsed = Number.parseInt(jumpInput.trim(), 10)
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(1, Math.min(safeTotal, parsed))
      onPageChange(clamped)
    }
    setJumpInput('')
  }

  const handleJumpKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitJump()
    }
  }

  return (
    <nav aria-label={ariaLabel} data-wii-pagination="" data-compact={compact ? '' : undefined} className={cn('wii-pagination', className)}>
      {total !== undefined && <span className="wii-pagination-total">{text('total', total)}</span>}
      <Button
        size="sm"
        variant="outline"
        disabled={current <= 1}
        onClick={() => onPageChange(current - 1)}
      >
        {messages.previousPage}
      </Button>
      {compact ? (
        <span className="wii-pagination-compact" aria-current="page">
          {current} / {safeTotal}
        </span>
      ) : (
        items.map(item =>
          typeof item === 'number' ? (
            <Button
              key={item}
              size="sm"
              variant={item === current ? 'primary' : 'outline'}
              aria-current={item === current ? 'page' : undefined}
              onClick={() => onPageChange(item)}
            >
              {item}
            </Button>
          ) : (
            <span key={item} className="wii-pagination-ellipsis" aria-hidden="true">
              …
            </span>
          ),
        )
      )}
      <Button
        size="sm"
        variant="outline"
        disabled={current >= safeTotal}
        onClick={() => onPageChange(current + 1)}
      >
        {messages.nextPage}
      </Button>
      {pageSize !== undefined && pageSizeOptions && pageSizeOptions.length > 0 && onPageSizeChange && (
        <NativeSelect
          size="sm"
          aria-label={text('pageSize')}
          className="wii-pagination-size"
          value={pageSize}
          onChange={e => onPageSizeChange(Number(e.target.value))}
        >
          {pageSizeOptions.map(opt => (
            <option key={opt} value={opt}>
              {text('perPage', opt)}
            </option>
          ))}
        </NativeSelect>
      )}
      {showQuickJumper && (
        <span className="wii-pagination-jumper">
          <span>{text('jump')}</span>
          <Input
            type="text"
            size="sm"
            inputMode="numeric"
            aria-label={text('jumpInput')}
            className="wii-pagination-jump-input"
            value={jumpInput}
            placeholder={String(current)}
            onChange={e => setJumpInput(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={handleJumpKey}
            onBlur={commitJump}
          />
          <span>{text('pageSuffix')}</span>
        </span>
      )}
    </nav>
  )
}
