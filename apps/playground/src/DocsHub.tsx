import { useState } from 'react'
import { Badge, Button, Card, UIProvider } from '@weimin96/wiui'

type DocSectionId = 'getting-started' | 'design-system' | 'pillars' | 'toolchain' | 'maturity'

const SECTIONS: Array<{ id: DocSectionId; label: string }> = [
  { id: 'getting-started', label: '开始使用' },
  { id: 'design-system', label: '设计系统与预设' },
  { id: 'pillars', label: '四大能力方向' },
  { id: 'toolchain', label: 'CLI / MCP / 迁移' },
  { id: 'maturity', label: '成熟度与性能' },
]

export function DocsHub() {
  const [section, setSection] = useState<DocSectionId>('getting-started')

  return (
    <UIProvider theme="light" preset="clean" density="default">
      <div style={{ maxWidth: 1040, margin: '0 auto', padding: '24px 20px', display: 'grid', gap: 20 }}>
        <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid var(--wii-border)', paddingBottom: 16 }}>
          <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 22 }}>WiUI 文档中心</h1>
              <Badge tone="primary">React 19</Badge>
              <Badge tone="success" dot>10 Stable Core</Badge>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--wii-muted)' }}>
              面向 AI 原生应用、专业工作台和数据密集型软件的 React 组件与交互系统
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button size="sm" variant="outline" onClick={() => { window.location.search = '' }}>
              组件浏览站
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { window.location.search = '?view=lab' }}>
              工程验证区
            </Button>
          </div>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '200px minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
          <nav aria-label="文档目录" style={{ display: 'grid', gap: 4 }}>
            {SECTIONS.map(item => (
              <Button
                key={item.id}
                size="sm"
                variant={section === item.id ? 'primary' : 'ghost'}
                onClick={() => setSection(item.id)}
                style={{ justifyContent: 'flex-start' }}
              >
                {item.label}
              </Button>
            ))}
          </nav>

          <main style={{ display: 'grid', gap: 16 }}>
            {section === 'getting-started' && (
              <Card.Root style={{ padding: 20, display: 'grid', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>安装与接入（Vite / Next.js / 已有项目）</h2>
                <pre style={{ margin: 0, padding: 12, borderRadius: 8, background: 'var(--wii-surface-sunken)', overflow: 'auto', fontSize: 12 }}>
                  <code>{`npm install @weimin96/wiui@beta\n\n// 全局样式（无需 Tailwind）\nimport '@weimin96/wiui/styles.css'\nimport { UIProvider, Button } from '@weimin96/wiui'\n\n// 或按组件独立引入\nimport { Button } from '@weimin96/wiui/button'\nimport '@weimin96/wiui/styles/button.css'`}</code>
                </pre>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--wii-muted)' }}>
                  Next.js App Router 请在根 Layout 引入样式，并在 <code>&apos;use client&apos;</code> 边界内挂载交互组件；纯 Node SSR 与 Next.js 水合均受 CI 门禁验证。
                </p>
              </Card.Root>
            )}

            {section === 'design-system' && (
              <Card.Root style={{ padding: 20, display: 'grid', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>6 级视觉层级与 4 套产品预设</h2>
                <p style={{ margin: 0, fontSize: 13 }}>
                  内置 <code>--wii-layer-&#123;canvas,surface,panel,control,overlay,focus&#125;</code> 层级变量，配合 <code>clean</code>（SaaS）、<code>studio</code>（IDE/GIS）、<code>expressive</code>（AI 创意）、<code>touch</code>（触屏）四套预设与 3 档信息密度。
                </p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--wii-muted)' }}>
                  默认内置 <code>zh-CN</code>，按需引入 <code>en-US</code>、<code>ja-JP</code>、<code>ar-SA</code>（自动启用 RTL 方向与本地化周起始日）。
                </p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--wii-muted)' }}>
                  <strong>明确不做 Figma 组件库</strong>：WiUI 坚持代码优先，仅提供设计变量 JSON 导出，不维护独立 <code>.fig</code> 组件设计稿，所有视觉与交互规范以代码和 Playground 校准矩阵为准。
                </p>
              </Card.Root>
            )}

            {section === 'pillars' && (
              <Card.Root style={{ padding: 20, display: 'grid', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>四大能力方向</h2>
                <ul style={{ margin: 0, paddingInlineStart: 18, display: 'grid', gap: 6, fontSize: 13 }}>
                  <li><strong>WiUI Core</strong>：高可靠原语、类型化 Form/SchemaForm、浮层焦点栈与无障碍契约。</li>
                  <li><strong>WiUI Data</strong>：双向虚拟化 DataGrid（行/列 ID 身份安全、固定列、CSV/聚合、服务端块缓存）、TreeGrid、EditableTable、QueryBuilder、MiniChart/Heatmap/Trend/Sparkline。</li>
                  <li><strong>WiUI Workspace</strong>：DockLayout（布局撤销重做）、PropertyGrid、LayerPanel、HistoryPanel、MiniMap、NodeEditor、CanvasToolbar、Ruler、CommandRegistry 与 TransactionBus。</li>
                  <li><strong>WiUI AI</strong>：SSE 流式运行时、OpenAI/Vercel AI/Anthropic 适配器、增量可插拔 StreamingMarkdown、RunInspector、ToolCallTree、ArtifactViewer、ChangeReview、ApprovalQueue、ConversationTree、ContextInspector、CostBreakdown、PromptEditor、AgentGraph 与 RunReplay。</li>
                </ul>
              </Card.Root>
            )}

            {section === 'toolchain' && (
              <Card.Root style={{ padding: 20, display: 'grid', gap: 12 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>独立 CLI、MCP Server 与自动迁移</h2>
                <pre style={{ margin: 0, padding: 12, borderRadius: 8, background: 'var(--wii-surface-sunken)', overflow: 'auto', fontSize: 12 }}>
                  <code>{`# 独立项目初始化与环境诊断\nnpx @weimin96/wiui-cli init --preset studio\nnpx @weimin96/wiui-cli add DataStudio\nnpx @weimin96/wiui-cli doctor\n\n# 自动迁移旧版 UIProvider 语言包与废弃属性\npnpm codemod src/ --dry-run\n\n# 启动只读 AI MCP Server\npnpm mcp`}</code>
                </pre>
              </Card.Root>
            )}

            {section === 'maturity' && (
              <Card.Root style={{ padding: 20, display: 'grid', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>组件成熟度分级与质量门禁</h2>
                <p style={{ margin: 0, fontSize: 13 }}>
                  10 个高频基础原语（Button、Input、Dialog、AlertDialog、Drawer、Popover、Tooltip、Tabs、Select、Toast）已晋升 <strong>stable</strong>，5 个核心复合组件处于 <strong>beta</strong>，专业场景组件处于 <strong>preview</strong>。
                </p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--wii-muted)' }}>
                  每次发布前均经过公共 API 零破坏检查、WCAG 2.2 AA 对比度检查、Gzip 包体积预算、纯 Node SSR、消费端打包演练与完整 Vitest 回归。
                </p>
              </Card.Root>
            )}
          </main>
        </div>
      </div>
    </UIProvider>
  )
}
