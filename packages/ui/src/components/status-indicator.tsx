import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import { Badge, type BadgeProps, type SemanticTone } from './display.js'
import { Spinner } from './feedback.js'
import { Tooltip } from './tooltip.js'
import { cn } from './cn.js'

export type StatusIndicatorProps = Omit<ComponentPropsWithRef<'span'>, 'children' | 'role' | 'aria-live' | 'aria-label'> & {
  /** 简短的状态名称；仅图标模式下同样必填。 */
  label: string
  /** 补充原因或操作说明；悬停或键盘聚焦时显示，收起时仍可读屏。 */
  description?: string
  tone?: SemanticTone
  size?: BadgeProps['size']
  /** 非交互装饰图标；省略时显示语义色圆点。 */
  icon?: ReactNode
  /** 加载时以一个 Spinner 替代自定义图标或圆点及其动效，尊重减少动效偏好。 */
  loading?: boolean
  /** pulse 轻微呼吸，stagger 仅逐段点亮带 data-wii-motion-segment 标记的 SVG 部分；未标记的图标保持静止。 */
  motion?: 'none' | 'pulse' | 'stagger'
  /** 只显示图标，保留可读屏名称，键盘聚焦可查看提示。 */
  iconOnly?: boolean
  /** 启用礼貌播报，仅用于重要的状态变化。包括加载态在内默认不播报。 */
  announce?: boolean
}

// Tooltip.Trigger injects its ID into aria-describedby while open. Refer to
// the same reason only once, preserving any unrelated host instructions.
function StatusFace({ hostDescription, reasonId, 'aria-describedby': tooltipId, ...props }: BadgeProps & {
  hostDescription?: string
  reasonId?: string
}) {
  const ids = [hostDescription, reasonId && (tooltipId || reasonId)].filter(Boolean).join(' ')
  return <Badge {...props} aria-describedby={ids || undefined} />
}

export function StatusIndicator({
  label, description, tone = 'neutral', size = 'sm', icon, loading = false,
  motion = 'none', iconOnly = false, announce = false, className, tabIndex,
  'aria-describedby': hostDescription, ...props
}: StatusIndicatorProps) {
  const id = useId()
  const reasonId = description ? id : undefined
  const hasIcon = icon != null && typeof icon !== 'boolean'
  const withTooltip = iconOnly || Boolean(description)
  const pulse = !loading && (motion === 'pulse' || (motion === 'stagger' && hasIcon))

  const indicator = (
    <StatusFace
      {...props}
      data-wii-status-indicator=""
      data-icon-only={iconOnly ? '' : undefined}
      role={announce ? 'status' : iconOnly ? 'img' : undefined}
      aria-label={iconOnly && !announce ? label : undefined}
      hostDescription={hostDescription}
      reasonId={reasonId}
      tabIndex={tabIndex ?? (withTooltip ? 0 : undefined)}
      variant="plain"
      tone={tone}
      size={size}
      dot={!hasIcon && !loading}
      indicator={loading ? <Spinner size={size} /> : icon}
      pulse={pulse}
      pulsePattern={motion === 'stagger' ? 'stagger' : 'pulse'}
      className={cn('wii-status-indicator', className)}
    >
      {!iconOnly ? <span data-wii-status-label="">{label}</span> : announce ? <span className="wii-sr-only" data-wii-status-label="">{label}</span> : null}
    </StatusFace>
  )

  // Keep an opted-in live region mounted when a new state adds/removes a reason.
  if (!withTooltip && !announce) return indicator
  return (
    <Tooltip.Root disabled={!withTooltip}>
      <Tooltip.Trigger>{indicator}</Tooltip.Trigger>
      <Tooltip.Content>
        {iconOnly && <span aria-hidden={description ? true : undefined}>{label}</span>}
        {iconOnly && description && <br />}
        {description}
      </Tooltip.Content>
      {description && <span hidden id={reasonId}>{description}</span>}
    </Tooltip.Root>
  )
}
