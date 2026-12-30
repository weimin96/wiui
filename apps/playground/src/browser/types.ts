import type { ReactNode } from 'react'

export type DemoVariant = {
  id: string
  label: string
}

export type DemoDefinition = {
  /** 一句话说明何时使用该组件。 */
  summary?: string
  /** 可切换的变体；省略时只展示默认形态。 */
  variants?: DemoVariant[]
  /** 返回该变体下的实时预览节点。 */
  render: (variant: string) => ReactNode
  /** 返回与当前变体匹配、可直接复制到消费端的最小示例代码。 */
  code: (variant: string) => string
  /** 预览区使用更紧凑的内边距（例如内联控件）。 */
  compact?: boolean
}

export type DemoRegistry = Record<string, DemoDefinition>
