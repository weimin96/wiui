import { StatusExamples } from './demos-status-example.js'
import exampleCode from './demos-status-example.tsx?raw'
import type { DemoRegistry } from './types.js'

export const statusIndicatorDemos: DemoRegistry = {
  StatusIndicator: {
    summary: '在行内显示静态或运行状态。悬停或聚焦图标可查看原因；默认不播报，重要的状态变化可用 announce。',
    render: () => <StatusExamples />,
    code: () => exampleCode,
    compact: true,
  },
}
