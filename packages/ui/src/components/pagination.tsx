import { Button } from './button.js'
import { cn } from './cn.js'

export type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  ariaLabel?: string
  className?: string
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  ariaLabel = '分页导航',
  className,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages)
  const current = Math.max(1, Math.min(safeTotal, page))

  const pages: number[] = []
  const start = Math.max(1, current - 2)
  const end = Math.min(safeTotal, start + 4)
  for (let i = start; i <= end; i += 1) {
    pages.push(i)
  }

  return (
    <nav aria-label={ariaLabel} data-wii-pagination="" className={cn('wii-pagination', className)}>
      <Button
        size="sm"
        variant="outline"
        disabled={current <= 1}
        onClick={() => onPageChange(current - 1)}
      >
        上一页
      </Button>
      {pages.map(num => (
        <Button
          key={num}
          size="sm"
          variant={num === current ? 'primary' : 'outline'}
          aria-current={num === current ? 'page' : undefined}
          onClick={() => onPageChange(num)}
        >
          {num}
        </Button>
      ))}
      <Button
        size="sm"
        variant="outline"
        disabled={current >= safeTotal}
        onClick={() => onPageChange(current + 1)}
      >
        下一页
      </Button>
    </nav>
  )
}
