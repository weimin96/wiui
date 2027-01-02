import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { GitBranch, Wifi } from 'lucide-react'
import {
  Alert,
  AlertDialog,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  ContextMenu,
  Description,
  Drawer,
  DropdownMenu,
  Empty,
  Grid,
  HoverCard,
  IconButton,
  Input,
  Menu,
  Pagination,
  Popover,
  Progress,
  Result,
  ScrollArea,
  Separator,
  Skeleton,
  Spinner,
  Stack,
  Statistic,
  Switch,
  Table,
  Tag,
  Tooltip,
  UIProvider,
  type MenuItem,
} from '@weimin96/wiui'
import type { DemoRegistry } from './types.js'

const frameStyle: CSSProperties = {
  display: 'grid',
  gap: 12,
  width: '100%',
  maxWidth: 600,
  minWidth: 0,
}

const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 8,
  minWidth: 0,
}

const hintStyle: CSSProperties = {
  margin: 0,
  color: 'var(--wii-muted)',
  fontSize: '0.8125rem',
  lineHeight: 1.6,
}

const subtleTextStyle: CSSProperties = {
  color: 'var(--wii-muted)',
  fontSize: '0.8125rem',
  lineHeight: 1.5,
}

const fieldStyle: CSSProperties = {
  display: 'grid',
  gap: 6,
  minWidth: 0,
}

const labelStyle: CSSProperties = {
  color: 'var(--wii-text)',
  fontSize: '0.8125rem',
  fontWeight: 550,
}

const tileStyle: CSSProperties = {
  minWidth: 0,
  padding: '10px 12px',
  border: '1px solid var(--wii-border)',
  borderRadius: 'var(--wii-radius-control)',
  background: 'var(--wii-surface)',
  color: 'var(--wii-text)',
  font: 'inherit',
  textAlign: 'left',
}

const skeletonSurfaceStyle: CSSProperties = {
  display: 'grid',
  gap: 12,
  padding: 16,
  border: '1px solid var(--wii-border)',
  borderRadius: 'var(--wii-radius-container)',
  background: 'var(--wii-surface)',
  minWidth: 0,
}

const avatarImage = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0d8068"/><circle cx="32" cy="25" r="11" fill="#d7f3e8"/><path d="M12 64c2-15 11-22 20-22s18 7 20 22" fill="#d7f3e8"/></svg>',
)}`

function Status({ children }: { children: ReactNode }) {
  return (
    <p aria-live="polite" style={hintStyle}>
      {children}
    </p>
  )
}

/* ---------- Tooltip ---------- */

function TooltipHoverPreview() {
  const [copied, setCopied] = useState(false)

  return (
    <div style={frameStyle}>
      <div style={rowStyle}>
        <Tooltip.Root delayDuration={120}>
          <Tooltip.Trigger>
            <Button variant="outline" onClick={() => setCopied(true)}>
              {copied ? '已复制' : '复制链接'}
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>{copied ? '链接已复制' : '复制当前条目链接'}</Tooltip.Content>
        </Tooltip.Root>
      </div>
      <Status>最近操作：{copied ? '已复制链接' : '尚未复制'}</Status>
    </div>
  )
}

function TooltipFocusPreview() {
  const [opened, setOpened] = useState(false)
  const [menuAction, setMenuAction] = useState('尚未选择')
  const explanation = useId()

  return (
    <div style={frameStyle}>
      <p id={explanation} style={hintStyle}>此处仅查看操作说明，不会修改数据。</p>
      <div style={rowStyle}>
        <Tooltip.Root delayDuration={120}>
          <Tooltip.Trigger>
            <Button variant="outline" aria-describedby={explanation} onClick={() => setOpened(true)}>
              查看快捷键
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>⌘K 打开命令面板，⌘/ 查看全部快捷键</Tooltip.Content>
        </Tooltip.Root>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <IconButton aria-label="更多说明" aria-describedby={explanation} tooltip="打开说明菜单">⋯</IconButton>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => setMenuAction('查看列表')}>查看列表</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setMenuAction('了解详情')}>了解详情</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
      <Status>最近操作：{opened ? '已打开快捷键列表' : '尚未打开'} · {menuAction}</Status>
    </div>
  )
}

function TooltipPlacementPreview() {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const longName = 'MacBook-Pro-Backend-' + 'LongDeviceName'.repeat(16) + ' · 这是一段需要完整阅读的设备连接说明。'
  return <div style={frameStyle}>
    <Tooltip.Root delayDuration={120}>
      <Tooltip.Trigger><Button variant="outline" data-testid="edge-anchor">边缘设备提示</Button></Tooltip.Trigger>
      <Tooltip.Content>{longName}</Tooltip.Content>
    </Tooltip.Root>
    <div ref={setHost} data-testid="local-tooltip-portal" style={{ position: 'relative', transform: 'translate(14px, 8px) scale(.95)', height: 0 }} />
    <UIProvider portalContainer={host}>
      <div data-testid="tooltip-scroll-container" style={{ overflow: 'auto', height: 136, border: '1px solid var(--wii-border)' }}>
        <div style={{ height: 410, padding: 18 }}>
          <Tooltip.Root delayDuration={120}>
            <Tooltip.Trigger><Button variant="outline">局部容器提示</Button></Tooltip.Trigger>
            <Tooltip.Content sideOffset={10}>滚动区域内的说明 · LongDeviceName</Tooltip.Content>
          </Tooltip.Root>
        </div>
      </div>
    </UIProvider>
    <p style={hintStyle}>提示在窗口边缘自动调整方位，长文本按可用空间换行。</p>
  </div>
}

const tooltipPlacementCode = `
<Tooltip.Root>
  <Tooltip.Trigger>
    <Button variant="outline">边缘设备提示</Button>
  </Tooltip.Trigger>
  <Tooltip.Content sideOffset={6}>MacBook-Pro-Backend-LongDeviceName · 设备连接说明</Tooltip.Content>
</Tooltip.Root>
`

const tooltipHoverCode = `
import { useState } from 'react'
import { Button, Tooltip } from '@weimin96/wiui'

function CopyLinkButton() {
  const [copied, setCopied] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Tooltip.Root delayDuration={120}>
        <Tooltip.Trigger>
          <Button variant="outline" onClick={() => setCopied(true)}>
            {copied ? '已复制' : '复制链接'}
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>{copied ? '链接已复制' : '复制当前条目链接'}</Tooltip.Content>
      </Tooltip.Root>
      <p>最近操作：{copied ? '已复制链接' : '尚未复制'}</p>
    </div>
  )
}
`

const tooltipFocusCode = `
import { useId, useState } from 'react'
import { Button, DropdownMenu, IconButton, Tooltip } from '@weimin96/wiui'

function ShortcutTooltip() {
  const [opened, setOpened] = useState(false)
  const [menuAction, setMenuAction] = useState('尚未选择')
  const description = useId()
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <p id={description}>此处仅查看操作说明，不会修改数据。</p>
      <Tooltip.Root delayDuration={120}>
        <Tooltip.Trigger>
          <Button variant="outline" aria-describedby={description} onClick={() => setOpened(true)}>
            查看快捷键
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>⌘K 打开命令面板，⌘/ 查看全部快捷键</Tooltip.Content>
      </Tooltip.Root>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <IconButton aria-label="更多说明" aria-describedby={description} tooltip="打开说明菜单">⋯</IconButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onSelect={() => setMenuAction('查看列表')}>查看列表</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => setMenuAction('了解详情')}>了解详情</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <p>最近操作：{opened ? '已打开快捷键列表' : '尚未打开'} · {menuAction}</p>
    </div>
  )
}
`

/* ---------- Card ---------- */

function CardSelectablePreview() {
  const [selected, setSelected] = useState(false)
  const [lastAction, setLastAction] = useState('未操作')

  return (
    <div style={frameStyle}>
      <Card.Root interactive selected={selected}>
        <Card.Header>
          <Card.Title>
            <Card.PrimaryAction onClick={() => setLastAction('打开规则')}>邮件通知</Card.PrimaryAction>
          </Card.Title>
          <Card.Actions>
            <Checkbox
              aria-label="选择邮件通知"
              checked={selected}
              onChange={event => {
                const next = event.target.checked
                setSelected(next)
                setLastAction(next ? '勾选卡片' : '取消勾选')
              }}
            />
          </Card.Actions>
        </Card.Header>
        <Card.Content>收件人 24 人 · 模板 3 个 · 最近修改于 10:24</Card.Content>
        <Card.Footer>
          <Badge tone="success">已启用</Badge>
          <span style={subtleTextStyle}>类型：规则</span>
        </Card.Footer>
      </Card.Root>
      <Status>
        选中：{selected ? '是' : '否'} · 最近操作：{lastAction}
      </Status>
    </div>
  )
}

function CardMenuPreview() {
  const [lastAction, setLastAction] = useState('未操作')

  return (
    <div style={frameStyle}>
      <Card.Root padding="none" gap="none">
        <Card.Header appearance="subtle" density="compact" divider>
          <Card.Heading leading={<GitBranch />}>
            <Card.Title as="h3">每日构建摘要</Card.Title>
            <Card.Description truncate>main 分支 · 今天 09:42</Card.Description>
          </Card.Heading>
          <Card.Actions>
            <Button size="sm" variant="ghost" onClick={() => setLastAction('查看变更')}>查看变更</Button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                <IconButton aria-label="更多卡片操作">⋯</IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content>
                <DropdownMenu.Item onSelect={() => setLastAction('复制标识')}>复制标识</DropdownMenu.Item>
                <DropdownMenu.Separator />
                <DropdownMenu.Item danger onSelect={() => setLastAction('归档卡片')}>
                  归档
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </Card.Actions>
        </Card.Header>
        <Card.Content style={{ padding: '0.75rem 1rem' }}>12 个任务通过，耗时 4 分 18 秒。</Card.Content>
        <Card.Footer padding="sm">
          <Badge tone="success">构建成功</Badge>
        </Card.Footer>
      </Card.Root>
      <Status>最近操作：{lastAction}</Status>
    </div>
  )
}

const cardSelectableCode = `
import { useState } from 'react'
import { Badge, Card, Checkbox } from '@weimin96/wiui'

function RuleCard() {
  const [selected, setSelected] = useState(false)
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Card.Root interactive selected={selected}>
        <Card.Header>
          <Card.Title>
            <Card.PrimaryAction onClick={() => setLastAction('打开规则')}>邮件通知</Card.PrimaryAction>
          </Card.Title>
          <Card.Actions>
            <Checkbox
              aria-label="选择邮件通知"
              checked={selected}
              onChange={event => {
                const next = event.target.checked
                setSelected(next)
                setLastAction(next ? '勾选卡片' : '取消勾选')
              }}
            />
          </Card.Actions>
        </Card.Header>
        <Card.Content>收件人 24 人 · 模板 3 个 · 最近修改于 10:24</Card.Content>
        <Card.Footer>
          <Badge tone="success">已启用</Badge>
          <span>类型：规则</span>
        </Card.Footer>
      </Card.Root>
      <p>选中：{selected ? '是' : '否'} · 最近操作：{lastAction}</p>
    </div>
  )
}
`

const cardMenuCode = `
import { useState } from 'react'
import { GitBranch } from 'lucide-react'
import { Badge, Button, Card, DropdownMenu, IconButton } from '@weimin96/wiui'

function BuildCard() {
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Card.Root padding="none" gap="none">
        <Card.Header appearance="subtle" density="compact" divider>
          <Card.Heading leading={<GitBranch />}>
            <Card.Title as="h3">每日构建摘要</Card.Title>
            <Card.Description truncate>main 分支 · 今天 09:42</Card.Description>
          </Card.Heading>
          <Card.Actions>
            <Button size="sm" variant="ghost" onClick={() => setLastAction('查看变更')}>查看变更</Button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                <IconButton aria-label="更多卡片操作">⋯</IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content>
                <DropdownMenu.Item onSelect={() => setLastAction('复制标识')}>复制标识</DropdownMenu.Item>
                <DropdownMenu.Separator />
                <DropdownMenu.Item danger onSelect={() => setLastAction('归档卡片')}>归档</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </Card.Actions>
        </Card.Header>
        <Card.Content style={{ padding: '0.75rem 1rem' }}>12 个任务通过，耗时 4 分 18 秒。</Card.Content>
        <Card.Footer padding="sm">
          <Badge tone="success">构建成功</Badge>
        </Card.Footer>
      </Card.Root>
      <p>最近操作：{lastAction}</p>
    </div>
  )
}
`

/* ---------- Badge ---------- */

function SegmentedSignalIcon() {
  const order = (index: number) => ({ '--wii-motion-segment-index': index } as CSSProperties)
  return <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
    <circle cx="12" cy="20" r="1" data-wii-motion-segment="" style={order(0)} fill="currentColor" stroke="none" />
    <path d="M9 16a4 4 0 0 1 6 0" data-wii-motion-segment="" style={order(1)} />
    <path d="M6 12.5a8.5 8.5 0 0 1 12 0" data-wii-motion-segment="" style={order(2)} />
    <path d="M3 9a13 13 0 0 1 18 0" data-wii-motion-segment="" style={order(3)} />
  </svg>
}

function BadgeStatusPreview() {
  return (
    <div style={rowStyle}>
      <Badge tone="success">运行中</Badge>
      <Badge tone="warning">待同步</Badge>
      <Badge tone="danger">已停用</Badge>
      <Badge variant="plain" tone="success" dot pulse>协作中</Badge>
      <Badge variant="plain" tone="warning" dot>待处理</Badge>
      <Badge variant="plain" tone="danger" dot>异常</Badge>
      <Badge variant="plain" tone="neutral" dot>离线</Badge>
      <Badge variant="plain" tone="primary" dot>已就绪</Badge>
      <Badge variant="plain" tone="primary" dot={false}>已配置</Badge>
      <Badge variant="plain" tone="success" indicator={<Wifi size={14} />} pulse>在线</Badge>
      <Badge variant="plain" tone="success" indicator={<SegmentedSignalIcon />} pulse pulsePattern="stagger">信号在线</Badge>
    </div>
  )
}

function BadgeMetaPreview() {
  return (
    <div style={rowStyle}>
      <Badge tone="primary">v2.8</Badge>
      <Badge tone="neutral">只读</Badge>
      <Badge tone="neutral">共 12 项</Badge>
    </div>
  )
}

const badgeStatusCode = `
import { Badge } from '@weimin96/wiui'
import { Wifi } from 'lucide-react'
import type { CSSProperties } from 'react'

function SegmentedSignalIcon() {
  const order = (index: number) => ({ '--wii-motion-segment-index': index } as CSSProperties)
  return <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none">
    <circle cx="12" cy="20" r="1" data-wii-motion-segment="" style={order(0)} fill="currentColor" stroke="none" />
    <path d="M9 16a4 4 0 0 1 6 0" data-wii-motion-segment="" style={order(1)} />
    <path d="M6 12.5a8.5 8.5 0 0 1 12 0" data-wii-motion-segment="" style={order(2)} />
    <path d="M3 9a13 13 0 0 1 18 0" data-wii-motion-segment="" style={order(3)} />
  </svg>
}

export function ServiceBadges() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge tone="success">运行中</Badge>
      <Badge tone="warning">待同步</Badge>
      <Badge tone="danger">已停用</Badge>
      <Badge variant="plain" tone="success" dot pulse>协作中</Badge>
      <Badge variant="plain" tone="warning" dot>待处理</Badge>
      <Badge variant="plain" tone="danger" dot>异常</Badge>
      <Badge variant="plain" tone="neutral" dot>离线</Badge>
      <Badge variant="plain" tone="primary" dot>已就绪</Badge>
      <Badge variant="plain" tone="primary" dot={false}>已配置</Badge>
      <Badge variant="plain" tone="success" indicator={<Wifi size={14} />} pulse>在线</Badge>
      <Badge variant="plain" tone="success" indicator={<SegmentedSignalIcon />} pulse pulsePattern="stagger">信号在线</Badge>
    </div>
  )
}
`

const badgeMetaCode = `
import { Badge } from '@weimin96/wiui'

export function ReleaseBadges() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge tone="primary">v2.8</Badge>
      <Badge tone="neutral">只读</Badge>
      <Badge tone="neutral">共 12 项</Badge>
    </div>
  )
}
`

/* ---------- Tag ---------- */

const initialTags = ['仅内部', '含敏感字段', '可导出']

function TagRemovablePreview() {
  const [tags, setTags] = useState(initialTags)

  return (
    <div style={frameStyle}>
      <div style={rowStyle}>
        {tags.length > 0 ? (
          tags.map(tag => (
            <Tag
              key={tag}
              removable
              removeLabel={`移除标签 ${tag}`}
              onRemove={() => setTags(previous => previous.filter(item => item !== tag))}
            >
              {tag}
            </Tag>
          ))
        ) : (
          <span style={subtleTextStyle}>标签已清空</span>
        )}
      </div>
      {tags.length < initialTags.length && (
        <div>
          <Button size="sm" variant="outline" onClick={() => setTags(initialTags)}>
            恢复标签
          </Button>
        </div>
      )}
      <Status>剩余 {tags.length} 个标签</Status>
    </div>
  )
}

function TagTonesPreview() {
  return (
    <div style={rowStyle}>
      <Tag tone="primary">平台工程</Tag>
      <Tag tone="success">已验证</Tag>
      <Tag tone="warning">待复核</Tag>
      <Tag tone="danger">已阻塞</Tag>
      <Tag tone="neutral">只读</Tag>
    </div>
  )
}

const tagRemovableCode = `
import { useState } from 'react'
import { Button, Tag } from '@weimin96/wiui'

const initialTags = ['仅内部', '含敏感字段', '可导出']

function EditableTags() {
  const [tags, setTags] = useState(initialTags)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {tags.length > 0 ? (
          tags.map(tag => (
            <Tag
              key={tag}
              removable
              removeLabel={'移除标签 ' + tag}
              onRemove={() => setTags(previous => previous.filter(item => item !== tag))}
            >
              {tag}
            </Tag>
          ))
        ) : (
          <span>标签已清空</span>
        )}
      </div>
      {tags.length < initialTags.length && (
        <Button size="sm" variant="outline" onClick={() => setTags(initialTags)}>
          恢复标签
        </Button>
      )}
      <p>剩余 {tags.length} 个标签</p>
    </div>
  )
}
`

const tagTonesCode = `
import { Tag } from '@weimin96/wiui'

export function TagTones() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Tag tone="primary">平台工程</Tag>
      <Tag tone="success">已验证</Tag>
      <Tag tone="warning">待复核</Tag>
      <Tag tone="danger">已阻塞</Tag>
      <Tag tone="neutral">只读</Tag>
    </div>
  )
}
`

/* ---------- Avatar ---------- */

function AvatarIconPreview() {
  const icon = <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" fill="none" aria-hidden="true">
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </svg>
  return <Stack direction="horizontal" align="center" gap="sm">
    <Avatar alt="工作设备" fallback={icon} size="md" shape="rounded" decorative />
    <strong>工作设备</strong>
    <Avatar alt="备用设备" fallback={icon} size="lg" shape="rounded" />
  </Stack>
}

function AvatarSizesPreview() {
  return (
    <div style={rowStyle}>
      <span style={rowStyle}>
        <Avatar src={avatarImage} alt="林安" size="sm" />
        <span style={subtleTextStyle}>林安</span>
      </span>
      <span style={rowStyle}>
        <Avatar alt="周屿" fallback="周" size="md" />
        <span style={subtleTextStyle}>周屿</span>
      </span>
      <span style={rowStyle}>
        <Avatar alt="陈默" fallback="陈" size="lg" />
        <span style={subtleTextStyle}>陈默</span>
      </span>
    </div>
  )
}

function AvatarFallbackPreview() {
  const [broken, setBroken] = useState(false)

  return (
    <div style={frameStyle}>
      <div style={rowStyle}>
        <Avatar
          key={broken ? 'broken' : 'ok'}
          src={broken ? 'data:image/png;base64,invalid' : avatarImage}
          alt="林安"
          fallback="林"
          size="lg"
        />
        <div style={{ display: 'grid', gap: 2 }}>
          <strong>林安</strong>
          <span style={subtleTextStyle}>平台工程</span>
        </div>
      </div>
      <Switch checked={broken} onCheckedChange={setBroken} label="模拟图片加载失败" />
      <Status>当前显示：{broken ? '姓名首字回退' : '头像图片'}</Status>
    </div>
  )
}

const avatarSizesCode = `
import { Avatar } from '@weimin96/wiui'

export function MemberAvatars() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
      <Avatar src="/avatar.png" alt="林安" fallback="林" size="sm" />
      <Avatar alt="周屿" fallback="周" size="md" />
      <Avatar alt="陈默" fallback="陈" size="lg" />
    </div>
  )
}
`

const avatarFallbackCode = `
import { useState } from 'react'
import { Avatar, Switch } from '@weimin96/wiui'

function AvatarFallback() {
  const [broken, setBroken] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Avatar
        key={broken ? 'broken' : 'ok'}
        src={broken ? 'data:image/png;base64,invalid' : '/avatar.png'}
        alt="林安"
        fallback="林"
        size="lg"
      />
      <Switch checked={broken} onCheckedChange={setBroken} label="模拟图片加载失败" />
      <p>当前显示：{broken ? '姓名首字回退' : '头像图片'}</p>
    </div>
  )
}
`

/* ---------- Statistic ---------- */

function StatisticOverviewPreview() {
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const weekly = period === 'week'

  return (
    <div style={frameStyle}>
      <div style={rowStyle}>
        <Button size="sm" variant={weekly ? 'primary' : 'outline'} onClick={() => setPeriod('week')}>
          本周
        </Button>
        <Button size="sm" variant={weekly ? 'outline' : 'primary'} onClick={() => setPeriod('month')}>
          本月
        </Button>
      </div>
      <Statistic
        label="已完成任务"
        value={weekly ? '128 项' : '542 项'}
        delta={weekly ? '+12.4%' : '+8.1%'}
        deltaTone="positive"
        hint={weekly ? '较上周' : '较上月'}
      />
    </div>
  )
}

function StatisticTargetPreview() {
  const [healthy, setHealthy] = useState(false)

  return (
    <div style={frameStyle}>
      <Statistic
        label="同步成功率"
        value={healthy ? '96.4%' : '92.1%'}
        delta={healthy ? '+1.9%' : '-2.3%'}
        deltaTone={healthy ? 'positive' : 'negative'}
        hint={healthy ? '高于目标 95%' : '目标 95%'}
      />
      <div>
        <Button size="sm" variant="outline" onClick={() => setHealthy(value => !value)}>
          {healthy ? '查看异常样本' : '查看正常样本'}
        </Button>
      </div>
      <Status>当前样本：{healthy ? '正常' : '异常'}</Status>
    </div>
  )
}

const statisticOverviewCode = `
import { useState } from 'react'
import { Button, Statistic } from '@weimin96/wiui'

function TaskStatistic() {
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const weekly = period === 'week'
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button size="sm" variant={weekly ? 'primary' : 'outline'} onClick={() => setPeriod('week')}>本周</Button>
        <Button size="sm" variant={weekly ? 'outline' : 'primary'} onClick={() => setPeriod('month')}>本月</Button>
      </div>
      <Statistic
        label="已完成任务"
        value={weekly ? '128 项' : '542 项'}
        delta={weekly ? '+12.4%' : '+8.1%'}
        deltaTone="positive"
        hint={weekly ? '较上周' : '较上月'}
      />
    </div>
  )
}
`

const statisticTargetCode = `
import { useState } from 'react'
import { Button, Statistic } from '@weimin96/wiui'

function SuccessRateStatistic() {
  const [healthy, setHealthy] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Statistic
        label="同步成功率"
        value={healthy ? '96.4%' : '92.1%'}
        delta={healthy ? '+1.9%' : '-2.3%'}
        deltaTone={healthy ? 'positive' : 'negative'}
        hint={healthy ? '高于目标 95%' : '目标 95%'}
      />
      <Button size="sm" variant="outline" onClick={() => setHealthy(value => !value)}>
        {healthy ? '查看异常样本' : '查看正常样本'}
      </Button>
      <p>当前样本：{healthy ? '正常' : '异常'}</p>
    </div>
  )
}
`

/* ---------- Description ---------- */

function DescriptionTwoPreview() {
  return (
    <Description
      columns={2}
      items={[
        { key: 'project', label: '项目名称', value: '邮件通知' },
        { key: 'env', label: '环境', value: '生产' },
        { key: 'owner', label: '负责人', value: '林安' },
        { key: 'synced', label: '最近同步', value: '今天 10:24' },
      ]}
    />
  )
}

function DescriptionWidePreview() {
  return (
    <Description
      columns={3}
      items={[
        { key: 'service', label: '服务', value: 'notify-worker' },
        { key: 'version', label: '版本', value: 'v2.8.1' },
        { key: 'status', label: '状态', value: '运行中' },
        { key: 'trigger', label: '触发条件', value: '构建失败或部署完成', span: 3 },
      ]}
    />
  )
}

const descriptionTwoCode = `
import { Description } from '@weimin96/wiui'

export function ProjectInfo() {
  return (
    <Description
      columns={2}
      items={[
        { key: 'project', label: '项目名称', value: '邮件通知' },
        { key: 'env', label: '环境', value: '生产' },
        { key: 'owner', label: '负责人', value: '林安' },
        { key: 'synced', label: '最近同步', value: '今天 10:24' },
      ]}
    />
  )
}
`

const descriptionWideCode = `
import { Description } from '@weimin96/wiui'

export function ServiceInfo() {
  return (
    <Description
      columns={3}
      items={[
        { key: 'service', label: '服务', value: 'notify-worker' },
        { key: 'version', label: '版本', value: 'v2.8.1' },
        { key: 'status', label: '状态', value: '运行中' },
        { key: 'trigger', label: '触发条件', value: '构建失败或部署完成', span: 3 },
      ]}
    />
  )
}
`

/* ---------- Alert ---------- */

type AlertKind = 'info' | 'success' | 'warning' | 'danger'

const alertConfig: Record<
  AlertKind,
  { title: string; body: string; action: string; done: string }
> = {
  info: {
    title: '维护窗口',
    body: '今晚 23:00 至 23:30 进行数据库升级。',
    action: '查看安排',
    done: '已打开维护安排',
  },
  success: {
    title: '配置已发布',
    body: '4 个服务已更新，预发布环境校验通过。',
    action: '查看记录',
    done: '已打开发布记录',
  },
  warning: {
    title: '待确认变更',
    body: '有 2 条本地配置尚未发布。',
    action: '查看变更',
    done: '已查看 2 条待发布配置',
  },
  danger: {
    title: '同步失败',
    body: '无法连接数据源，最近一次重试仍然失败。',
    action: '重试',
    done: '已重新发起同步',
  },
}

function AlertPreview({ kind }: { kind: AlertKind }) {
  const [feedback, setFeedback] = useState('未操作')
  const config = alertConfig[kind]

  return (
    <div style={frameStyle}>
      <Alert
        variant={kind}
        title={config.title}
        action={
          <Button
            size="sm"
            variant={kind === 'danger' ? 'danger' : 'outline'}
            onClick={() => setFeedback(config.done)}
          >
            {config.action}
          </Button>
        }
      >
        {config.body}
      </Alert>
      <Status>最近操作：{feedback}</Status>
    </div>
  )
}

const alertInfoCode = `
import { Alert, Button } from '@weimin96/wiui'

export function MaintenanceAlert() {
  return (
    <Alert
      variant="info"
      title="维护窗口"
      action={<Button size="sm" variant="outline">查看安排</Button>}
    >
      今晚 23:00 至 23:30 进行数据库升级。
    </Alert>
  )
}
`

const alertSuccessCode = `
import { Alert, Button } from '@weimin96/wiui'

export function PublishedAlert() {
  return (
    <Alert
      variant="success"
      title="配置已发布"
      action={<Button size="sm" variant="outline">查看记录</Button>}
    >
      4 个服务已更新，预发布环境校验通过。
    </Alert>
  )
}
`

const alertWarningCode = `
import { Alert, Button } from '@weimin96/wiui'

export function PendingChangesAlert() {
  return (
    <Alert
      variant="warning"
      title="待确认变更"
      action={<Button size="sm" variant="outline">查看变更</Button>}
    >
      有 2 条本地配置尚未发布。
    </Alert>
  )
}
`

const alertDangerCode = `
import { Alert, Button } from '@weimin96/wiui'

export function SyncFailedAlert() {
  return (
    <Alert
      variant="danger"
      title="同步失败"
      action={<Button size="sm" variant="danger">重试</Button>}
    >
      无法连接数据源，最近一次重试仍然失败。
    </Alert>
  )
}
`

/* ---------- Progress ---------- */

function ProgressActivePreview() {
  const [value, setValue] = useState(42)

  return (
    <div style={frameStyle}>
      <Progress label="上传安装包" value={value} showValue />
      <div style={rowStyle}>
        <Button
          size="sm"
          variant="primary"
          disabled={value >= 100}
          onClick={() => setValue(current => Math.min(100, current + 18))}
        >
          推进 18%
        </Button>
        <Button size="sm" variant="outline" disabled={value === 42} onClick={() => setValue(42)}>
          重置
        </Button>
      </div>
      <Status>当前阶段：{value >= 100 ? '已完成' : '上传中'}</Status>
    </div>
  )
}

function ProgressIndeterminatePreview() {
  const [cancelled, setCancelled] = useState(false)

  return (
    <div style={frameStyle}>
      {cancelled ? (
        <Status>统计已取消</Status>
      ) : (
        <Progress label="正在统计文件数" />
      )}
      <div>
        <Button size="sm" variant="outline" onClick={() => setCancelled(value => !value)}>
          {cancelled ? '重新统计' : '取消统计'}
        </Button>
      </div>
    </div>
  )
}

function ProgressCompletePreview() {
  const [confirmed, setConfirmed] = useState(false)

  return (
    <div style={frameStyle}>
      <Progress label="导出完成" value={100} showValue />
      <div>
        <Button
          size="sm"
          variant="outline"
          disabled={confirmed}
          onClick={() => setConfirmed(true)}
        >
          {confirmed ? '已确认' : '确认结果'}
        </Button>
      </div>
      <Status>导出 128 / 128 个文件{confirmed ? ' · 已确认' : ''}</Status>
    </div>
  )
}

const progressActiveCode = `
import { useState } from 'react'
import { Button, Progress } from '@weimin96/wiui'

function UploadProgress() {
  const [value, setValue] = useState(42)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Progress label="上传安装包" value={value} showValue />
      <div style={{ display: 'flex', gap: 8 }}>
        <Button
          size="sm"
          variant="primary"
          disabled={value >= 100}
          onClick={() => setValue(current => Math.min(100, current + 18))}
        >
          推进 18%
        </Button>
        <Button size="sm" variant="outline" disabled={value === 42} onClick={() => setValue(42)}>
          重置
        </Button>
      </div>
      <p>当前阶段：{value >= 100 ? '已完成' : '上传中'}</p>
    </div>
  )
}
`

const progressIndeterminateCode = `
import { useState } from 'react'
import { Button, Progress } from '@weimin96/wiui'

function CountingProgress() {
  const [cancelled, setCancelled] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      {cancelled ? <p>统计已取消</p> : <Progress label="正在统计文件数" />}
      <Button size="sm" variant="outline" onClick={() => setCancelled(value => !value)}>
        {cancelled ? '重新统计' : '取消统计'}
      </Button>
    </div>
  )
}
`

const progressCompleteCode = `
import { useState } from 'react'
import { Button, Progress } from '@weimin96/wiui'

function ExportProgress() {
  const [confirmed, setConfirmed] = useState(false)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Progress label="导出完成" value={100} showValue />
      <Button
        size="sm"
        variant="outline"
        disabled={confirmed}
        onClick={() => setConfirmed(true)}
      >
        {confirmed ? '已确认' : '确认结果'}
      </Button>
      <p>导出 128 / 128 个文件{confirmed ? ' · 已确认' : ''}</p>
    </div>
  )
}
`

/* ---------- Skeleton ---------- */

const skeletonPeople = [
  { id: 'lin', name: '林安', action: '已更新通知模板' },
  { id: 'zhou', name: '周屿', action: '已发布 v2.8.1' },
  { id: 'chen', name: '陈默', action: '已创建发布计划' },
]

function SkeletonPreview({ mode }: { mode: 'card' | 'list' }) {
  const [loading, setLoading] = useState(true)

  return (
    <div style={frameStyle}>
      <div aria-busy={loading} style={skeletonSurfaceStyle}>
        {mode === 'card' ? (
          loading ? (
            <>
              <div style={rowStyle}>
                <Skeleton width={36} height={36} circle />
                <div style={{ display: 'grid', gap: 6, flex: 1 }}>
                  <Skeleton width="38%" height={12} />
                  <Skeleton width="26%" height={10} />
                </div>
              </div>
              <Skeleton height={72} />
              <Skeleton width="76%" height={12} />
            </>
          ) : (
            <div style={{ display: 'grid', gap: 6 }}>
              <strong>发布计划 v2.8</strong>
              <span style={subtleTextStyle}>变更窗口：今晚 23:00</span>
              <span style={subtleTextStyle}>包含 6 个服务，3 项待确认</span>
            </div>
          )
        ) : loading ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {[0, 1, 2].map(index => (
              <div key={index} style={rowStyle}>
                <Skeleton width={28} height={28} circle />
                <div style={{ display: 'grid', gap: 6, flex: 1 }}>
                  <Skeleton width="42%" height={12} />
                  <Skeleton width="64%" height={10} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {skeletonPeople.map(person => (
              <div key={person.id} style={rowStyle}>
                <Avatar alt={person.name} fallback={person.name.slice(0, 1)} size="sm" />
                <span style={{ fontSize: '0.875rem' }}>
                  {person.name} · {person.action}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div>
        <Button size="sm" variant="outline" onClick={() => setLoading(value => !value)}>
          {loading ? '显示已加载内容' : '重新显示占位'}
        </Button>
      </div>
    </div>
  )
}

const skeletonCardCode = `
import { useState } from 'react'
import { Button, Skeleton } from '@weimin96/wiui'

function PlanSkeleton() {
  const [loading, setLoading] = useState(true)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div
        aria-busy={loading}
        style={{ display: 'grid', gap: 12, width: '100%', padding: 16, border: '1px solid var(--wii-border)', borderRadius: 12 }}
      >
        {loading ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Skeleton width={36} height={36} circle />
              <div style={{ display: 'grid', gap: 6, flex: 1 }}>
                <Skeleton width="38%" height={12} />
                <Skeleton width="26%" height={10} />
              </div>
            </div>
            <Skeleton height={72} />
            <Skeleton width="76%" height={12} />
          </>
        ) : (
          <div style={{ display: 'grid', gap: 6 }}>
            <strong>发布计划 v2.8</strong>
            <span>变更窗口：今晚 23:00</span>
            <span>包含 6 个服务，3 项待确认</span>
          </div>
        )}
      </div>
      <Button size="sm" variant="outline" onClick={() => setLoading(value => !value)}>
        {loading ? '显示已加载内容' : '重新显示占位'}
      </Button>
    </div>
  )
}
`

const skeletonListCode = `
import { useState } from 'react'
import { Avatar, Button, Skeleton } from '@weimin96/wiui'

const people = [
  { id: 'lin', name: '林安', action: '已更新通知模板' },
  { id: 'zhou', name: '周屿', action: '已发布 v2.8.1' },
  { id: 'chen', name: '陈默', action: '已创建发布计划' },
]

function MemberListSkeleton() {
  const [loading, setLoading] = useState(true)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div aria-busy={loading} style={{ display: 'grid', gap: 12, width: '100%' }}>
        {loading
          ? [0, 1, 2].map(index => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Skeleton width={28} height={28} circle />
                <div style={{ display: 'grid', gap: 6, flex: 1 }}>
                  <Skeleton width="42%" height={12} />
                  <Skeleton width="64%" height={10} />
                </div>
              </div>
            ))
          : people.map(person => (
              <div key={person.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar alt={person.name} fallback={person.name.slice(0, 1)} size="sm" />
                <span>{person.name} · {person.action}</span>
              </div>
            ))}
      </div>
      <Button size="sm" variant="outline" onClick={() => setLoading(value => !value)}>
        {loading ? '显示已加载内容' : '重新显示占位'}
      </Button>
    </div>
  )
}
`

/* ---------- Spinner ---------- */

function SpinnerSizesPreview() {
  return (
    <div style={rowStyle}>
      <span style={rowStyle}>
        <Spinner size="sm" label="检查更新中" />
        <span style={subtleTextStyle}>检查更新</span>
      </span>
      <span style={rowStyle}>
        <Spinner size="md" label="正在同步配置" />
        <span style={subtleTextStyle}>同步配置</span>
      </span>
      <span style={rowStyle}>
        <Spinner size="lg" label="正在初始化工作区" />
        <span style={subtleTextStyle}>初始化工作区</span>
      </span>
    </div>
  )
}

function SpinnerControlledPreview() {
  const [loading, setLoading] = useState(true)

  return (
    <div style={frameStyle}>
      <div style={{ ...skeletonSurfaceStyle, gap: 10 }}>
        <div style={rowStyle}>
          {loading ? <Spinner label="正在获取成员列表" /> : <span aria-hidden="true">✓</span>}
          <strong>{loading ? '正在获取成员列表' : '成员列表已更新'}</strong>
        </div>
        <span style={subtleTextStyle}>
          {loading ? '最近更新于 10:24' : '共 18 位成员'}
        </span>
      </div>
      <Switch checked={loading} onCheckedChange={setLoading} label="显示加载状态" />
    </div>
  )
}

const spinnerSizesCode = `
import { Spinner } from '@weimin96/wiui'

export function LoadingSizes() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Spinner size="sm" label="检查更新中" />检查更新
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Spinner size="md" label="正在同步配置" />同步配置
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Spinner size="lg" label="正在初始化工作区" />初始化工作区
      </span>
    </div>
  )
}
`

const spinnerControlledCode = `
import { useState } from 'react'
import { Spinner, Switch } from '@weimin96/wiui'

function MemberListLoading() {
  const [loading, setLoading] = useState(true)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {loading ? <Spinner label="正在获取成员列表" /> : <span aria-hidden="true">✓</span>}
        <strong>{loading ? '正在获取成员列表' : '成员列表已更新'}</strong>
      </div>
      <span>{loading ? '最近更新于 10:24' : '共 18 位成员'}</span>
      <Switch checked={loading} onCheckedChange={setLoading} label="显示加载状态" />
    </div>
  )
}
`

/* ---------- Empty ---------- */

function EmptyInitialPreview() {
  const [created, setCreated] = useState(false)

  return created ? (
    <div style={frameStyle}>
      <div style={{ ...tileStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'grid', gap: 2 }}>
          <strong>未命名模板</strong>
          <span style={subtleTextStyle}>刚刚创建</span>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setCreated(false)}>
          撤销
        </Button>
      </div>
      <Status>已创建 1 个模板</Status>
    </div>
  ) : (
    <div style={frameStyle}>
      <Empty
        variant="initial"
        title="还没有通知模板"
        description="创建模板后，可复用到多个触发规则。"
        action={
          <Button size="sm" variant="primary" onClick={() => setCreated(true)}>
            新建模板
          </Button>
        }
      />
    </div>
  )
}

function EmptyFilteredPreview() {
  const [cleared, setCleared] = useState(false)

  return cleared ? (
    <div style={frameStyle}>
      <div style={{ ...tileStyle, display: 'grid', gap: 6 }}>
        <strong>2 条通知记录</strong>
        <span style={subtleTextStyle}>发布成功 · 邮件通知</span>
        <span style={subtleTextStyle}>构建失败 · Webhook</span>
      </div>
      <div>
        <Button size="sm" variant="outline" onClick={() => setCleared(false)}>
          恢复筛选
        </Button>
      </div>
    </div>
  ) : (
    <div style={frameStyle}>
      <Empty
        variant="filtered"
        title="没有符合条件的通知"
        description="当前筛选：最近 24 小时 · 仅失败"
        action={
          <Button size="sm" variant="outline" onClick={() => setCleared(true)}>
            清除筛选
          </Button>
        }
      />
    </div>
  )
}

function EmptyErrorPreview() {
  const [loaded, setLoaded] = useState(false)

  return loaded ? (
    <div style={frameStyle}>
      <div style={{ ...tileStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'grid', gap: 2 }}>
          <strong>最近通知</strong>
          <span style={subtleTextStyle}>已加载 3 条记录</span>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setLoaded(false)}>
          模拟失败
        </Button>
      </div>
    </div>
  ) : (
    <div style={frameStyle}>
      <Empty
        variant="error"
        title="通知记录加载失败"
        description="服务暂时不可用，请稍后重试。"
        action={
          <Button size="sm" variant="outline" onClick={() => setLoaded(true)}>
            重试
          </Button>
        }
      />
    </div>
  )
}

const emptyInitialCode = `
import { useState } from 'react'
import { Button, Empty } from '@weimin96/wiui'

function EmptyTemplates() {
  const [created, setCreated] = useState(false)
  if (created) {
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: 12, border: '1px solid var(--wii-border)', borderRadius: 8 }}>
          <div>
            <strong>未命名模板</strong>
            <p style={{ margin: 0 }}>刚刚创建</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setCreated(false)}>撤销</Button>
        </div>
      </div>
    )
  }
  return (
    <Empty
      variant="initial"
      title="还没有通知模板"
      description="创建模板后，可复用到多个触发规则。"
      action={
        <Button size="sm" variant="primary" onClick={() => setCreated(true)}>
          新建模板
        </Button>
      }
    />
  )
}
`

const emptyFilteredCode = `
import { useState } from 'react'
import { Button, Empty } from '@weimin96/wiui'

function FilteredNotifications() {
  const [cleared, setCleared] = useState(false)
  if (cleared) {
    return (
      <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>
        <div style={{ display: 'grid', gap: 6 }}>
          <strong>2 条通知记录</strong>
          <span>发布成功 · 邮件通知</span>
          <span>构建失败 · Webhook</span>
        </div>
        <Button size="sm" variant="outline" onClick={() => setCleared(false)}>
          恢复筛选
        </Button>
      </div>
    )
  }
  return (
    <Empty
      variant="filtered"
      title="没有符合条件的通知"
      description="当前筛选：最近 24 小时 · 仅失败"
      action={
        <Button size="sm" variant="outline" onClick={() => setCleared(true)}>
          清除筛选
        </Button>
      }
    />
  )
}
`

const emptyErrorCode = `
import { useState } from 'react'
import { Button, Empty } from '@weimin96/wiui'

function RetryNotifications() {
  const [loaded, setLoaded] = useState(false)
  if (loaded) {
    return (
      <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>
        <div>
          <strong>最近通知</strong>
          <p style={{ margin: 0 }}>已加载 3 条记录</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setLoaded(false)}>
          模拟失败
        </Button>
      </div>
    )
  }
  return (
    <Empty
      variant="error"
      title="通知记录加载失败"
      description="服务暂时不可用，请稍后重试。"
      action={
        <Button size="sm" variant="outline" onClick={() => setLoaded(true)}>
          重试
        </Button>
      }
    />
  )
}
`

/* ---------- Result ---------- */

type ResultKind = 'success' | 'warning' | 'error'

const resultConfig: Record<
  ResultKind,
  {
    icon: string
    title: string
    description: string
    action: string
    done: string
    color: string
  }
> = {
  success: {
    icon: '✓',
    title: '版本已发布',
    description: 'v2.8.1 已部署到生产环境。',
    action: '查看发布记录',
    done: '已打开 v2.8.1 发布记录',
    color: 'var(--wii-success)',
  },
  warning: {
    icon: '!',
    title: '部分资源未就绪',
    description: '3 项资源中有 1 项仍在校验。',
    action: '查看待处理项',
    done: '待处理：storage-bucket',
    color: 'var(--wii-warning)',
  },
  error: {
    icon: '×',
    title: '配置校验失败',
    description: '2 个字段缺少必填值，未应用本次变更。',
    action: '返回修改',
    done: '已定位到 2 个缺失字段',
    color: 'var(--wii-danger)',
  },
}

function ResultPreview({ kind }: { kind: ResultKind }) {
  const [feedback, setFeedback] = useState('未操作')
  const config = resultConfig[kind]
  const icon = (
    <span
      style={{
        display: 'grid',
        placeItems: 'center',
        width: 36,
        height: 36,
        borderRadius: 999,
        background: `color-mix(in srgb, ${config.color} 14%, transparent)`,
        color: config.color,
        fontWeight: 700,
      }}
    >
      {config.icon}
    </span>
  )

  return (
    <div style={frameStyle}>
      <Result
        status={kind}
        icon={icon}
        title={config.title}
        description={config.description}
        actions={
          <Button size="sm" variant={kind === 'error' ? 'outline' : 'primary'} onClick={() => setFeedback(config.done)}>
            {config.action}
          </Button>
        }
      />
      <Status>最近操作：{feedback}</Status>
    </div>
  )
}

const resultSuccessCode = `
import { Button, Result } from '@weimin96/wiui'

export function PublishedResult() {
  return (
    <Result
      status="success"
      icon={<span aria-hidden="true">✓</span>}
      title="版本已发布"
      description="v2.8.1 已部署到生产环境。"
      actions={<Button size="sm" variant="primary">查看发布记录</Button>}
    />
  )
}
`

const resultWarningCode = `
import { Button, Result } from '@weimin96/wiui'

export function PartialResult() {
  return (
    <Result
      status="warning"
      icon={<span aria-hidden="true">!</span>}
      title="部分资源未就绪"
      description="3 项资源中有 1 项仍在校验。"
      actions={<Button size="sm" variant="primary">查看待处理项</Button>}
    />
  )
}
`

const resultErrorCode = `
import { Button, Result } from '@weimin96/wiui'

export function ValidationResult() {
  return (
    <Result
      status="error"
      icon={<span aria-hidden="true">×</span>}
      title="配置校验失败"
      description="2 个字段缺少必填值，未应用本次变更。"
      actions={<Button size="sm" variant="outline">返回修改</Button>}
    />
  )
}
`

/* ---------- Breadcrumb ---------- */

const breadcrumbTrail = ['工作台', '配置中心', '通知渠道', '邮件通知']

function BreadcrumbPreview({ separator }: { separator: string }) {
  const [depth, setDepth] = useState(breadcrumbTrail.length)
  const trail = breadcrumbTrail.slice(0, depth)
  const current = trail.at(-1) ?? '工作台'

  return (
    <div style={frameStyle}>
      <Breadcrumb
        separator={separator}
        items={trail.map((label, index) => ({
          id: label,
          label,
          onClick: () => setDepth(index + 1),
        }))}
      />
      <div style={rowStyle}>
        <Status>当前页：{current}</Status>
        {depth < breadcrumbTrail.length && (
          <Button size="sm" variant="outline" onClick={() => setDepth(breadcrumbTrail.length)}>
            返回邮件通知
          </Button>
        )}
      </div>
    </div>
  )
}

const breadcrumbSlashCode = `
import { useState } from 'react'
import { Breadcrumb, Button } from '@weimin96/wiui'

const trail = ['工作台', '配置中心', '通知渠道', '邮件通知']

function ChannelBreadcrumb() {
  const [depth, setDepth] = useState(trail.length)
  const visible = trail.slice(0, depth)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Breadcrumb
        separator="/"
        items={visible.map((label, index) => ({
          id: label,
          label,
          onClick: () => setDepth(index + 1),
        }))}
      />
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <p style={{ margin: 0 }}>当前页：{visible.at(-1) ?? '工作台'}</p>
        {depth < trail.length && (
          <Button size="sm" variant="outline" onClick={() => setDepth(trail.length)}>
            返回邮件通知
          </Button>
        )}
      </div>
    </div>
  )
}
`

const breadcrumbChevronCode = `
import { useState } from 'react'
import { Breadcrumb, Button } from '@weimin96/wiui'

const trail = ['工作台', '配置中心', '通知渠道', '邮件通知']

function ChannelBreadcrumb() {
  const [depth, setDepth] = useState(trail.length)
  const visible = trail.slice(0, depth)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Breadcrumb
        separator="›"
        items={visible.map((label, index) => ({
          id: label,
          label,
          onClick: () => setDepth(index + 1),
        }))}
      />
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <p style={{ margin: 0 }}>当前页：{visible.at(-1) ?? '工作台'}</p>
        {depth < trail.length && (
          <Button size="sm" variant="outline" onClick={() => setDepth(trail.length)}>
            返回邮件通知
          </Button>
        )}
      </div>
    </div>
  )
}
`

/* ---------- Pagination ---------- */

type PaginationPreviewProps = {
  initialPage: number
  totalPages: number
  totalItems: number
  pageSize: number
}

function PaginationPreview({
  initialPage,
  totalPages,
  totalItems,
  pageSize,
}: PaginationPreviewProps) {
  const [page, setPage] = useState(initialPage)
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)

  return (
    <div style={frameStyle}>
      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        ariaLabel="通知列表分页"
      />
      <div style={tileStyle}>
        <span style={subtleTextStyle} aria-live="polite">
          第 {page} 页 · 第 {start}–{end} 条，共 {totalItems} 条
        </span>
      </div>
    </div>
  )
}

const paginationFirstCode = `
import { useState } from 'react'
import { Pagination } from '@weimin96/wiui'

function NotificationPager() {
  const [page, setPage] = useState(1)
  const totalItems = 48
  const pageSize = 8
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Pagination page={page} totalPages={6} onPageChange={setPage} ariaLabel="通知列表分页" />
      <p>第 {page} 页 · 第 {start}–{end} 条，共 {totalItems} 条</p>
    </div>
  )
}
`

const paginationMiddleCode = `
import { useState } from 'react'
import { Pagination } from '@weimin96/wiui'

function NotificationPager() {
  const [page, setPage] = useState(6)
  const totalItems = 96
  const pageSize = 8
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Pagination page={page} totalPages={12} onPageChange={setPage} ariaLabel="通知列表分页" />
      <p>第 {page} 页 · 第 {start}–{end} 条，共 {totalItems} 条</p>
    </div>
  )
}
`

/* ---------- Menu ---------- */

function MenuPreview({ mode }: { mode: 'actions' | 'sort' }) {
  const [lastAction, setLastAction] = useState('未操作')
  const [sort, setSort] = useState<'updated' | 'name'>('updated')

  if (mode === 'sort') {
    const sortItems: MenuItem[] = [
      {
        id: 'updated',
        label: sort === 'updated' ? '✓ 按更新时间' : '按更新时间',
        onSelect: () => setSort('updated'),
      },
      {
        id: 'name',
        label: sort === 'name' ? '✓ 按名称' : '按名称',
        onSelect: () => setSort('name'),
      },
    ]

    return (
      <div style={{ ...frameStyle, maxWidth: 280 }}>
        <Menu aria-label="排序方式" items={sortItems} />
        <Status>当前排序：{sort === 'updated' ? '按更新时间' : '按名称'}</Status>
      </div>
    )
  }

  const actionItems: MenuItem[] = [
    {
      id: 'rename',
      label: '重命名',
      shortcut: 'F2',
      onSelect: () => setLastAction('重命名'),
    },
    {
      id: 'copy',
      label: '复制链接',
      shortcut: '⌘C',
      onSelect: () => setLastAction('已复制链接'),
    },
    {
      id: 'archive',
      label: '归档',
      disabled: true,
      onSelect: () => setLastAction('归档不可用'),
    },
    {
      id: 'delete',
      label: '删除',
      danger: true,
      onSelect: () => setLastAction('已选择删除'),
    },
  ]

  return (
    <div style={{ ...frameStyle, maxWidth: 280 }}>
      <Menu aria-label="文件操作" items={actionItems} />
      <Status>最近操作：{lastAction}</Status>
    </div>
  )
}

const menuActionsCode = `
import { useState } from 'react'
import { Menu, type MenuItem } from '@weimin96/wiui'

function FileMenu() {
  const [lastAction, setLastAction] = useState('未操作')
  const items: MenuItem[] = [
    { id: 'rename', label: '重命名', shortcut: 'F2', onSelect: () => setLastAction('重命名') },
    { id: 'copy', label: '复制链接', shortcut: '⌘C', onSelect: () => setLastAction('已复制链接') },
    { id: 'archive', label: '归档', disabled: true, onSelect: () => setLastAction('归档不可用') },
    { id: 'delete', label: '删除', danger: true, onSelect: () => setLastAction('已选择删除') },
  ]
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 280 }}>
      <Menu aria-label="文件操作" items={items} />
      <p>最近操作：{lastAction}</p>
    </div>
  )
}
`

const menuSortCode = `
import { useState } from 'react'
import { Menu } from '@weimin96/wiui'

function SortMenu() {
  const [sort, setSort] = useState<'updated' | 'name'>('updated')
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 280 }}>
      <Menu
        aria-label="排序方式"
        items={[
          {
            id: 'updated',
            label: sort === 'updated' ? '✓ 按更新时间' : '按更新时间',
            onSelect: () => setSort('updated'),
          },
          {
            id: 'name',
            label: sort === 'name' ? '✓ 按名称' : '按名称',
            onSelect: () => setSort('name'),
          },
        ]}
      />
      <p>当前排序：{sort === 'updated' ? '按更新时间' : '按名称'}</p>
    </div>
  )
}
`

/* ---------- Stack ---------- */

function StackVerticalPreview() {
  const [webhook, setWebhook] = useState('https://hooks.example.com/notify')
  const [secret, setSecret] = useState('whsec_2f8c9a1d')

  return (
    <div style={{ ...frameStyle, maxWidth: 440 }}>
      <Stack gap="md">
        <div style={fieldStyle}>
          <label htmlFor="demo-stack-webhook" style={labelStyle}>
            Webhook 地址
          </label>
          <Input
            id="demo-stack-webhook"
            value={webhook}
            onChange={event => setWebhook(event.target.value)}
          />
        </div>
        <div style={fieldStyle}>
          <label htmlFor="demo-stack-secret" style={labelStyle}>
            签名密钥
          </label>
          <Input
            id="demo-stack-secret"
            value={secret}
            onChange={event => setSecret(event.target.value)}
          />
        </div>
        <div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setWebhook('https://hooks.example.com/notify')
              setSecret('whsec_2f8c9a1d')
            }}
          >
            恢复默认
          </Button>
        </div>
      </Stack>
    </div>
  )
}

const stackFilters = [
  { id: 'all', label: '全部 12', summary: '全部通知' },
  { id: 'failed', label: '失败 2', summary: '仅失败' },
  { id: 'pending', label: '待重试 1', summary: '待重试' },
] as const

type StackFilter = (typeof stackFilters)[number]['id']

function StackHorizontalPreview() {
  const [scope, setScope] = useState<StackFilter>('all')
  const active = stackFilters.find(item => item.id === scope)

  return (
    <div style={frameStyle}>
      <Stack direction="horizontal" gap="sm" wrap align="center">
        {stackFilters.map(item => (
          <Button
            key={item.id}
            size="sm"
            variant={scope === item.id ? 'primary' : 'outline'}
            aria-pressed={scope === item.id}
            onClick={() => setScope(item.id)}
          >
            {item.label}
          </Button>
        ))}
        <span style={{ ...subtleTextStyle, marginLeft: 'auto' }}>
          当前：{active?.summary ?? '全部通知'}
        </span>
      </Stack>
    </div>
  )
}

const stackVerticalCode = `
import { useState } from 'react'
import { Button, Input, Stack } from '@weimin96/wiui'

function WebhookFields() {
  const [webhook, setWebhook] = useState('https://hooks.example.com/notify')
  const [secret, setSecret] = useState('whsec_2f8c9a1d')
  return (
    <Stack gap="md" style={{ maxWidth: 440 }}>
      <label style={{ display: 'grid', gap: 6 }}>
        Webhook 地址
        <Input value={webhook} onChange={event => setWebhook(event.target.value)} />
      </label>
      <label style={{ display: 'grid', gap: 6 }}>
        签名密钥
        <Input value={secret} onChange={event => setSecret(event.target.value)} />
      </label>
      <div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setWebhook('https://hooks.example.com/notify')
            setSecret('whsec_2f8c9a1d')
          }}
        >
          恢复默认
        </Button>
      </div>
    </Stack>
  )
}
`

const stackHorizontalCode = `
import { useState } from 'react'
import { Button, Stack } from '@weimin96/wiui'

const filters = [
  { id: 'all', label: '全部 12', summary: '全部通知' },
  { id: 'failed', label: '失败 2', summary: '仅失败' },
  { id: 'pending', label: '待重试 1', summary: '待重试' },
] as const

function NotificationFilters() {
  const [scope, setScope] = useState<(typeof filters)[number]['id']>('all')
  const active = filters.find(item => item.id === scope)
  return (
    <Stack direction="horizontal" gap="sm" wrap align="center">
      {filters.map(item => (
        <Button
          key={item.id}
          size="sm"
          variant={scope === item.id ? 'primary' : 'outline'}
          aria-pressed={scope === item.id}
          onClick={() => setScope(item.id)}
        >
          {item.label}
        </Button>
      ))}
      <span style={{ marginLeft: 'auto' }}>当前：{active?.summary ?? '全部通知'}</span>
    </Stack>
  )
}
`

/* ---------- Grid ---------- */

const gridMetrics = [
  { id: 'requests', label: '请求量', value: '12.4k' },
  { id: 'latency', label: '平均延迟', value: '84 ms' },
  { id: 'errors', label: '错误率', value: '0.12%' },
  { id: 'jobs', label: '运行中任务', value: '18' },
]

function GridPreview({ mode }: { mode: 'fixed' | 'auto' }) {
  const [selected, setSelected] = useState<string | null>(null)
  const selectedLabel = gridMetrics.find(item => item.id === selected)?.label

  return (
    <div style={frameStyle}>
      <Grid
        columns={mode === 'fixed' ? 3 : undefined}
        minItemWidth={mode === 'auto' ? 132 : undefined}
        gap="sm"
      >
        {gridMetrics.map(item => {
          const active = selected === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(current => (current === item.id ? null : item.id))}
              style={{
                ...tileStyle,
                display: 'grid',
                gap: 4,
                cursor: 'pointer',
                borderColor: active ? 'var(--wii-primary)' : 'var(--wii-border)',
                background: active ? 'var(--wii-surface-selected)' : 'var(--wii-surface)',
              }}
            >
              <span style={subtleTextStyle}>{item.label}</span>
              <strong style={{ fontSize: '1.25rem', fontVariantNumeric: 'tabular-nums' }}>
                {item.value}
              </strong>
            </button>
          )
        })}
      </Grid>
      <Status>已选择：{selectedLabel ?? '无'}</Status>
    </div>
  )
}

const gridFixedCode = `
import { useState } from 'react'
import { Grid } from '@weimin96/wiui'

const metrics = [
  { id: 'requests', label: '请求量', value: '12.4k' },
  { id: 'latency', label: '平均延迟', value: '84 ms' },
  { id: 'errors', label: '错误率', value: '0.12%' },
  { id: 'jobs', label: '运行中任务', value: '18' },
]

function MetricGrid() {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Grid columns={3} gap="sm">
        {metrics.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            style={{
              display: 'grid',
              gap: 4,
              padding: 12,
              textAlign: 'left',
              border: '1px solid var(--wii-border)',
              borderRadius: 'var(--wii-radius-control)',
              background: 'var(--wii-surface)',
              color: 'var(--wii-text)',
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </button>
        ))}
      </Grid>
      <p>已选择：{metrics.find(item => item.id === selected)?.label ?? '无'}</p>
    </div>
  )
}
`

const gridAutoCode = `
import { useState } from 'react'
import { Grid } from '@weimin96/wiui'

const metrics = [
  { id: 'requests', label: '请求量', value: '12.4k' },
  { id: 'latency', label: '平均延迟', value: '84 ms' },
  { id: 'errors', label: '错误率', value: '0.12%' },
  { id: 'jobs', label: '运行中任务', value: '18' },
]

function MetricGrid() {
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Grid minItemWidth={132} gap="sm">
        {metrics.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            style={{
              display: 'grid',
              gap: 4,
              padding: 12,
              textAlign: 'left',
              border: '1px solid var(--wii-border)',
              borderRadius: 'var(--wii-radius-control)',
              background: 'var(--wii-surface)',
              color: 'var(--wii-text)',
              font: 'inherit',
              cursor: 'pointer',
            }}
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </button>
        ))}
      </Grid>
      <p>已选择：{metrics.find(item => item.id === selected)?.label ?? '无'}</p>
    </div>
  )
}
`

/* ---------- ScrollArea ---------- */

const paraStyle: CSSProperties = {
  margin: '4px 0 0',
  color: 'var(--wii-muted)',
  fontSize: '0.875rem',
  lineHeight: 1.65,
}

const statValueStyle: CSSProperties = {
  fontSize: '1.25rem',
  fontVariantNumeric: 'tabular-nums',
}

const releaseRecords = [
  { id: 'v2.8.1', time: '今天 09:42', status: '部署成功' },
  { id: 'v2.8.0', time: '昨天 18:10', status: '部署成功' },
  { id: 'v2.7.9', time: '昨天 11:26', status: '部署成功' },
  { id: 'v2.7.8', time: '12 月 28 日 16:05', status: '已回滚' },
  { id: 'v2.7.7', time: '12 月 28 日 10:18', status: '部署成功' },
  { id: 'v2.7.6', time: '12 月 27 日 20:40', status: '部署成功' },
  { id: 'v2.7.5', time: '12 月 27 日 14:12', status: '部署成功' },
  { id: 'v2.7.4', time: '12 月 26 日 17:33', status: '部署成功' },
  { id: 'v2.7.3', time: '12 月 26 日 09:50', status: '构建取消' },
  { id: 'v2.7.2', time: '12 月 25 日 15:28', status: '部署成功' },
]

function ScrollAreaRecordsPreview() {
  const [selected, setSelected] = useState<string | null>(null)
  const current = releaseRecords.find(item => item.id === selected)

  return (
    <div style={frameStyle}>
      <ScrollArea
        maxHeight={190}
        tabIndex={0}
        aria-label="发布记录"
        style={{
          border: '1px solid var(--wii-border)',
          background: 'var(--wii-surface)',
          borderRadius: 'var(--wii-radius-control)',
        }}
      >
        {releaseRecords.map(item => {
          const active = item.id === selected
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                width: '100%',
                padding: '10px 12px',
                border: 0,
                borderBottom: '1px solid var(--wii-border-subtle)',
                background: active ? 'var(--wii-surface-selected)' : 'transparent',
                color: 'var(--wii-text)',
                font: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'grid', gap: 2 }}>
                <strong>{item.id}</strong>
                <span style={subtleTextStyle}>{item.time}</span>
              </span>
              <span style={subtleTextStyle}>{item.status}</span>
            </button>
          )
        })}
      </ScrollArea>
      <Status>最近选择：{current ? `${current.id} · ${current.status}` : '无'}</Status>
    </div>
  )
}

function ScrollAreaNotesPreview() {
  return (
    <div style={frameStyle}>
      <ScrollArea
        maxHeight={176}
        tabIndex={0}
        aria-label="配置说明"
        style={{
          border: '1px solid var(--wii-border)',
          background: 'var(--wii-surface)',
          borderRadius: 'var(--wii-radius-control)',
          padding: '14px 16px',
        }}
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <strong>重试策略</strong>
            <p style={paraStyle}>
              失败请求在 30 秒后重试，最多 3 次；超过阈值后暂停该通道并发出告警。
            </p>
          </div>
          <div>
            <strong>签名校验</strong>
            <p style={paraStyle}>
              每次投递都在 X-Wii-Signature 中携带 HMAC-SHA256 签名，接收端应校验时间戳与摘要。
            </p>
          </div>
          <div>
            <strong>投递范围</strong>
            <p style={paraStyle}>
              仅向订阅了对应事件的环境发送通知，预发布环境的失败不会触发生产告警。
            </p>
          </div>
          <div>
            <strong>限流</strong>
            <p style={paraStyle}>
              单个通道每分钟最多发送 120 条消息，超出的部分进入延迟队列。
            </p>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}

const scrollAreaRecordsCode = `
import { useState } from 'react'
import { ScrollArea } from '@weimin96/wiui'

const records = [
  { id: 'v2.8.1', time: '今天 09:42', status: '部署成功' },
  { id: 'v2.8.0', time: '昨天 18:10', status: '部署成功' },
  { id: 'v2.7.9', time: '昨天 11:26', status: '部署成功' },
  { id: 'v2.7.8', time: '12 月 28 日 16:05', status: '已回滚' },
  { id: 'v2.7.7', time: '12 月 28 日 10:18', status: '部署成功' },
  { id: 'v2.7.6', time: '12 月 27 日 20:40', status: '部署成功' },
  { id: 'v2.7.5', time: '12 月 27 日 14:12', status: '部署成功' },
  { id: 'v2.7.4', time: '12 月 26 日 17:33', status: '部署成功' },
  { id: 'v2.7.3', time: '12 月 26 日 09:50', status: '构建取消' },
  { id: 'v2.7.2', time: '12 月 25 日 15:28', status: '部署成功' },
]

function ReleaseHistory() {
  const [selected, setSelected] = useState<string | null>(null)
  const current = records.find(item => item.id === selected)
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ScrollArea maxHeight={190} tabIndex={0} aria-label="发布记录" style={{ border: '1px solid var(--wii-border)' }}>
        {records.map(item => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              width: '100%',
              padding: '10px 12px',
              border: 0,
              borderBottom: '1px solid var(--wii-border-subtle)',
              background: selected === item.id ? 'var(--wii-surface-selected)' : 'transparent',
              color: 'var(--wii-text)',
              font: 'inherit',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <span>{item.id} · {item.time}</span>
            <span>{item.status}</span>
          </button>
        ))}
      </ScrollArea>
      <p>最近选择：{current ? current.id + ' · ' + current.status : '无'}</p>
    </div>
  )
}
`

const scrollAreaNotesCode = `
import { ScrollArea } from '@weimin96/wiui'

export function ChannelNotes() {
  return (
    <ScrollArea
      maxHeight={176}
      tabIndex={0}
      aria-label="配置说明"
      style={{ padding: '14px 16px', border: '1px solid var(--wii-border)', borderRadius: 8 }}
    >
      <div style={{ display: 'grid', gap: 14 }}>
        <section>
          <strong>重试策略</strong>
          <p>失败请求在 30 秒后重试，最多 3 次；超过阈值后暂停该通道并发出告警。</p>
        </section>
        <section>
          <strong>签名校验</strong>
          <p>每次投递都在 X-Wii-Signature 中携带 HMAC-SHA256 签名，接收端应校验时间戳与摘要。</p>
        </section>
        <section>
          <strong>投递范围</strong>
          <p>仅向订阅了对应事件的环境发送通知，预发布环境的失败不会触发生产告警。</p>
        </section>
        <section>
          <strong>限流</strong>
          <p>单个通道每分钟最多发送 120 条消息，超出的部分进入延迟队列。</p>
        </section>
      </div>
    </ScrollArea>
  )
}
`

/* ---------- Separator ---------- */

function SeparatorHorizontalPreview() {
  return (
    <div style={{ ...frameStyle, maxWidth: 440 }}>
      <div style={fieldStyle}>
        <span style={labelStyle}>触发条件</span>
        <span style={{ fontSize: '0.875rem' }}>构建失败或部署完成</span>
      </div>
      <Separator />
      <div style={fieldStyle}>
        <span style={labelStyle}>接收人</span>
        <span style={{ fontSize: '0.875rem' }}>平台工程 · 4 人</span>
      </div>
      <Separator />
      <div style={fieldStyle}>
        <span style={labelStyle}>最近发送</span>
        <span style={{ fontSize: '0.875rem' }}>今天 10:24 · 邮件通知</span>
      </div>
    </div>
  )
}

function SeparatorVerticalPreview() {
  return (
    <div style={{ ...frameStyle, maxWidth: 440 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: 16,
          padding: '12px 14px',
          border: '1px solid var(--wii-border)',
          borderRadius: 'var(--wii-radius-container)',
          background: 'var(--wii-surface)',
        }}
      >
        <div style={{ display: 'grid', gap: 4, flex: '1 1 0', minWidth: 0 }}>
          <span style={subtleTextStyle}>成功率</span>
          <strong style={statValueStyle}>99.2%</strong>
        </div>
        <Separator orientation="vertical" />
        <div style={{ display: 'grid', gap: 4, flex: '1 1 0', minWidth: 0 }}>
          <span style={subtleTextStyle}>平均延迟</span>
          <strong style={statValueStyle}>84 ms</strong>
        </div>
      </div>
    </div>
  )
}

const separatorHorizontalCode = `
import { Separator } from '@weimin96/wiui'

export function RuleSections() {
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 440 }}>
      <div>
        <strong>触发条件</strong>
        <p style={{ margin: '4px 0 0' }}>构建失败或部署完成</p>
      </div>
      <Separator />
      <div>
        <strong>接收人</strong>
        <p style={{ margin: '4px 0 0' }}>平台工程 · 4 人</p>
      </div>
      <Separator />
      <div>
        <strong>最近发送</strong>
        <p style={{ margin: '4px 0 0' }}>今天 10:24 · 邮件通知</p>
      </div>
    </div>
  )
}
`

const separatorVerticalCode = `
import { Separator } from '@weimin96/wiui'

export function ChannelMetrics() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'stretch',
        gap: 16,
        padding: '12px 14px',
        maxWidth: 440,
        border: '1px solid var(--wii-border)',
        borderRadius: 12,
      }}
    >
      <div style={{ display: 'grid', gap: 4, flex: '1 1 0' }}>
        <span>成功率</span>
        <strong>99.2%</strong>
      </div>
      <Separator orientation="vertical" />
      <div style={{ display: 'grid', gap: 4, flex: '1 1 0' }}>
        <span>平均延迟</span>
        <strong>84 ms</strong>
      </div>
    </div>
  )
}
`

/* ---------- Table ---------- */

type TableRowData = {
  id: string
  name: string
  env: string
  status: '成功' | '运行中' | '待同步'
  duration: string
  docs: number
}

const tableRows: TableRowData[] = [
  { id: 'b-128', name: '邮件通知', env: '生产', status: '成功', duration: '1.8 秒', docs: 24 },
  { id: 'b-129', name: 'Webhook 重试', env: '预发布', status: '运行中', duration: '—', docs: 8 },
  { id: 'b-130', name: '日报汇总', env: '生产', status: '成功', duration: '2.4 秒', docs: 36 },
  { id: 'b-131', name: '附件清理', env: '测试', status: '待同步', duration: '—', docs: 12 },
]

function statusTone(status: TableRowData['status']): 'success' | 'primary' | 'warning' {
  if (status === '成功') return 'success'
  if (status === '运行中') return 'primary'
  return 'warning'
}

function TableOverviewPreview() {
  return (
    <div style={frameStyle}>
      <Table.Root aria-label="最近任务">
        <Table.Header>
          <Table.Row>
            <Table.Head scope="col">任务</Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head scope="col">耗时</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {tableRows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={statusTone(row.status)}>{row.status}</Badge>
              </Table.Cell>
              <Table.Cell>{row.duration}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </div>
  )
}

type TableSortKey = 'name' | 'docs'
type TableSortDirection = 'asc' | 'desc'

function TableSortablePreview() {
  const [sortKey, setSortKey] = useState<TableSortKey>('docs')
  const [direction, setDirection] = useState<TableSortDirection>('desc')
  const sortedRows = tableRows.slice().sort((left, right) => {
    const factor = direction === 'asc' ? 1 : -1
    if (sortKey === 'name') return left.name.localeCompare(right.name, 'zh-CN') * factor
    return (left.docs - right.docs) * factor
  })

  const toggleSort = (key: TableSortKey) => {
    if (sortKey === key) {
      setDirection(current => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setDirection(key === 'docs' ? 'desc' : 'asc')
  }

  const arrowFor = (key: TableSortKey) =>
    sortKey === key ? (direction === 'asc' ? ' ↑' : ' ↓') : ' ↕'

  return (
    <div style={frameStyle}>
      <Table.Root aria-label="最近任务（可排序）">
        <Table.Header>
          <Table.Row>
            <Table.Head
              scope="col"
              aria-sort={
                sortKey === 'name' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
              }
            >
              <Button size="xs" variant="ghost" onClick={() => toggleSort('name')}>
                任务{arrowFor('name')}
              </Button>
            </Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head
              scope="col"
              aria-sort={
                sortKey === 'docs' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
              }
            >
              <Button size="xs" variant="ghost" onClick={() => toggleSort('docs')}>
                文档数{arrowFor('docs')}
              </Button>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {sortedRows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={statusTone(row.status)}>{row.status}</Badge>
              </Table.Cell>
              <Table.Cell>{row.docs}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <Status>
        排序：{sortKey === 'name' ? '任务名称' : '文档数'} · {direction === 'asc' ? '升序' : '降序'}
      </Status>
    </div>
  )
}

function TableWidePreview() {
  const rows = [
    { id: 'run-2041', name: '全量重建搜索索引', env: '生产', status: '运行中', queue: 'high', started: '22:14:08', duration: '3.2 秒', docs: 128, owner: '林溪', error: '—' },
    { id: 'run-2040', name: '同步企业知识库目录', env: '生产', status: '成功', queue: 'normal', started: '22:02:41', duration: '1.8 秒', docs: 64, owner: '周岚', error: '—' },
    { id: 'run-2039', name: '生成周报摘要附件', env: '预发布', status: '待同步', queue: 'low', started: '21:58:12', duration: '—', docs: 12, owner: '陈屿', error: '等待远端确认' },
    { id: 'run-2038', name: '清理过期导出文件', env: '生产', status: '成功', queue: 'low', started: '21:40:03', duration: '4.6 秒', docs: 8, owner: '林溪', error: '—' },
    { id: 'run-2037', name: '刷新权限快照', env: '测试', status: '成功', queue: 'normal', started: '21:22:17', duration: '0.9 秒', docs: 21, owner: '周岚', error: '—' },
    { id: 'run-2036', name: '重试 Webhook 投递', env: '生产', status: '运行中', queue: 'high', started: '21:10:54', duration: '—', docs: 3, owner: '陈屿', error: '上次超时 1 次' },
  ]
  return (
    <div style={{ ...frameStyle, maxWidth: 640 }}>
      <Table.Root aria-label="宽表格：运行记录" style={{ minWidth: 1080 }}>
        <Table.Header>
          <Table.Row>
            <Table.Head scope="col">运行 ID</Table.Head>
            <Table.Head scope="col">任务名称</Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head scope="col">队列</Table.Head>
            <Table.Head scope="col">开始时间</Table.Head>
            <Table.Head scope="col">耗时</Table.Head>
            <Table.Head scope="col">文档数</Table.Head>
            <Table.Head scope="col">负责人</Table.Head>
            <Table.Head scope="col">最近错误</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.id}</Table.Cell>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={row.status === '成功' ? 'success' : row.status === '运行中' ? 'primary' : 'warning'}>
                  {row.status}
                </Badge>
              </Table.Cell>
              <Table.Cell>{row.queue}</Table.Cell>
              <Table.Cell>{row.started}</Table.Cell>
              <Table.Cell>{row.duration}</Table.Cell>
              <Table.Cell>{row.docs}</Table.Cell>
              <Table.Cell>{row.owner}</Table.Cell>
              <Table.Cell>{row.error}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <Status>内容宽于容器时，顶部会出现镜像横向滚动条并与底部滚动同步。</Status>
    </div>
  )
}

const tableWideCode = `
import { Badge, Table } from '@weimin96/wiui'

const rows = [
  { id: 'run-1', name: '全量索引同步', env: '生产', status: '成功', startedAt: '20:00', duration: '4.2s', owner: '平台组', lastError: '—' },
  { id: 'run-2', name: '向量增量更新', env: '预发布', status: '运行中', startedAt: '20:04', duration: '—', owner: '检索组', lastError: '—' },
]

export function WideRunsTable() {
  return (
    <div style={{ maxWidth: 640 }}>
      <Table.Root aria-label="运行记录" style={{ minWidth: 1080 }}>
        <Table.Header>
          <Table.Row>
            <Table.Head scope="col">运行 ID</Table.Head>
            <Table.Head scope="col">任务名称</Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head scope="col">开始时间</Table.Head>
            <Table.Head scope="col">耗时</Table.Head>
            <Table.Head scope="col">负责人</Table.Head>
            <Table.Head scope="col">最近错误</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.id}</Table.Cell>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={row.status === '成功' ? 'success' : 'primary'}>{row.status}</Badge>
              </Table.Cell>
              <Table.Cell>{row.startedAt}</Table.Cell>
              <Table.Cell>{row.duration}</Table.Cell>
              <Table.Cell>{row.owner}</Table.Cell>
              <Table.Cell>{row.lastError}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </div>
  )
}
`

const tableOverviewCode = `
import { Badge, Table } from '@weimin96/wiui'

const rows = [
  { id: 'b-128', name: '邮件通知', env: '生产', status: '成功', duration: '1.8 秒', docs: 24 },
  { id: 'b-129', name: 'Webhook 重试', env: '预发布', status: '运行中', duration: '—', docs: 8 },
  { id: 'b-130', name: '日报汇总', env: '生产', status: '成功', duration: '2.4 秒', docs: 36 },
  { id: 'b-131', name: '附件清理', env: '测试', status: '待同步', duration: '—', docs: 12 },
]

export function RecentRunsTable() {
  return (
    <Table.Root aria-label="最近任务">
      <Table.Header>
        <Table.Row>
          <Table.Head scope="col">任务</Table.Head>
          <Table.Head scope="col">环境</Table.Head>
          <Table.Head scope="col">状态</Table.Head>
          <Table.Head scope="col">耗时</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map(row => (
          <Table.Row key={row.id}>
            <Table.Cell>{row.name}</Table.Cell>
            <Table.Cell>{row.env}</Table.Cell>
            <Table.Cell>
              <Badge tone={row.status === '成功' ? 'success' : row.status === '运行中' ? 'primary' : 'warning'}>
                {row.status}
              </Badge>
            </Table.Cell>
            <Table.Cell>{row.duration}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  )
}
`

const tableSortableCode = `
import { useState } from 'react'
import { Badge, Button, Table } from '@weimin96/wiui'

const rows = [
  { id: 'b-128', name: '邮件通知', env: '生产', status: '成功', docs: 24 },
  { id: 'b-129', name: 'Webhook 重试', env: '预发布', status: '运行中', docs: 8 },
  { id: 'b-130', name: '日报汇总', env: '生产', status: '成功', docs: 36 },
  { id: 'b-131', name: '附件清理', env: '测试', status: '待同步', docs: 12 },
]

function SortableRunsTable() {
  const [sortKey, setSortKey] = useState<'name' | 'docs'>('docs')
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc')
  const sortedRows = rows.slice().sort((left, right) => {
    const factor = direction === 'asc' ? 1 : -1
    if (sortKey === 'name') return left.name.localeCompare(right.name, 'zh-CN') * factor
    return (left.docs - right.docs) * factor
  })
  const toggleSort = (key: 'name' | 'docs') => {
    if (sortKey === key) {
      setDirection(current => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setDirection(key === 'docs' ? 'desc' : 'asc')
  }
  const arrowFor = (key: 'name' | 'docs') =>
    sortKey === key ? (direction === 'asc' ? ' ↑' : ' ↓') : ' ↕'
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <Table.Root aria-label="最近任务（可排序）">
        <Table.Header>
          <Table.Row>
            <Table.Head
              scope="col"
              aria-sort={sortKey === 'name' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
            >
              <Button size="xs" variant="ghost" onClick={() => toggleSort('name')}>
                任务{arrowFor('name')}
              </Button>
            </Table.Head>
            <Table.Head scope="col">环境</Table.Head>
            <Table.Head scope="col">状态</Table.Head>
            <Table.Head
              scope="col"
              aria-sort={sortKey === 'docs' ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
            >
              <Button size="xs" variant="ghost" onClick={() => toggleSort('docs')}>
                文档数{arrowFor('docs')}
              </Button>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {sortedRows.map(row => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.env}</Table.Cell>
              <Table.Cell>
                <Badge tone={row.status === '成功' ? 'success' : row.status === '运行中' ? 'primary' : 'warning'}>
                  {row.status}
                </Badge>
              </Table.Cell>
              <Table.Cell>{row.docs}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <p>
        排序：{sortKey === 'name' ? '任务名称' : '文档数'} · {direction === 'asc' ? '升序' : '降序'}
      </p>
    </div>
  )
}
`

/* ---------- HoverCard ---------- */

function HoverCardProfilePreview() {
  const [viewed, setViewed] = useState('尚未查看')
  const trigger = <Button variant="outline">林安</Button>
  const content = (
    <div style={{ display: 'grid', gap: 10, minWidth: 0 }}>
      <div style={rowStyle}>
        <Avatar src={avatarImage} alt="林安" size="md" />
        <div style={{ display: 'grid', gap: 2 }}>
          <strong>林安</strong>
          <span style={subtleTextStyle}>平台工程</span>
        </div>
      </div>
      <span style={subtleTextStyle}>负责通知通道与构建流水线。</span>
      <div>
        <Button size="sm" variant="primary" onClick={() => setViewed('林安')}>
          查看成员
        </Button>
      </div>
    </div>
  )

  return (
    <div style={frameStyle}>
      <HoverCard trigger={trigger} content={content} openDelay={120} closeDelay={150} />
      <Status>最近查看：{viewed}</Status>
    </div>
  )
}

function HoverCardReleasePreview() {
  const [viewed, setViewed] = useState('尚未打开')
  const trigger = <Button variant="outline">v2.8.1</Button>
  const content = (
    <div style={{ display: 'grid', gap: 8, minWidth: 0 }}>
      <div style={rowStyle}>
        <strong>v2.8.1</strong>
        <Badge tone="success">已发布</Badge>
      </div>
      <span style={subtleTextStyle}>今天 09:42 · 包含 6 项变更</span>
      <div>
        <Button size="sm" variant="outline" onClick={() => setViewed('发布说明')}>
          打开发布说明
        </Button>
      </div>
    </div>
  )

  return (
    <div style={frameStyle}>
      <HoverCard trigger={trigger} content={content} openDelay={120} closeDelay={150} />
      <Status>最近查看：{viewed}</Status>
    </div>
  )
}

const hoverCardProfileCode = `
import { useState } from 'react'
import { Avatar, Button, HoverCard } from '@weimin96/wiui'

function MemberHoverCard() {
  const [viewed, setViewed] = useState('尚未查看')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <HoverCard
        openDelay={120}
        closeDelay={150}
        trigger={<Button variant="outline">林安</Button>}
        content={
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar alt="林安" fallback="林" size="md" />
              <div>
                <strong>林安</strong>
                <div>平台工程</div>
              </div>
            </div>
            <span>负责通知通道与构建流水线。</span>
            <Button size="sm" variant="primary" onClick={() => setViewed('林安')}>
              查看成员
            </Button>
          </div>
        }
      />
      <p>最近查看：{viewed}</p>
    </div>
  )
}
`

const hoverCardReleaseCode = `
import { useState } from 'react'
import { Badge, Button, HoverCard } from '@weimin96/wiui'

function ReleaseHoverCard() {
  const [viewed, setViewed] = useState('尚未打开')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <HoverCard
        openDelay={120}
        closeDelay={150}
        trigger={<Button variant="outline">v2.8.1</Button>}
        content={
          <div style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <strong>v2.8.1</strong>
              <Badge tone="success">已发布</Badge>
            </div>
            <span>今天 09:42 · 包含 6 项变更</span>
            <Button size="sm" variant="outline" onClick={() => setViewed('发布说明')}>
              打开发布说明
            </Button>
          </div>
        }
      />
      <p>最近查看：{viewed}</p>
    </div>
  )
}
`

/* ---------- Popover ---------- */

type NotificationFilter = {
  onlyFailed: boolean
  lastWeek: boolean
}

function filterSummary(filter: NotificationFilter) {
  if (filter.onlyFailed && filter.lastWeek) return '仅失败 · 最近 7 天'
  if (filter.onlyFailed) return '仅失败'
  if (filter.lastWeek) return '最近 7 天'
  return '全部通知'
}

function PopoverFilterPreview() {
  const [applied, setApplied] = useState<NotificationFilter>({ onlyFailed: false, lastWeek: false })
  const [draft, setDraft] = useState<NotificationFilter>({ onlyFailed: false, lastWeek: false })

  return (
    <div style={frameStyle}>
      <div>
        <Popover.Root
          onOpenChange={next => {
            if (next) setDraft(applied)
          }}
        >
          <Popover.Trigger>
            <Button variant="outline">筛选条件</Button>
          </Popover.Trigger>
          <Popover.Content style={{ display: 'grid', gap: 12 }}>
            <Checkbox
              label="仅看失败"
              checked={draft.onlyFailed}
              onChange={event =>
                setDraft(previous => ({ ...previous, onlyFailed: event.target.checked }))
              }
            />
            <Checkbox
              label="最近 7 天"
              checked={draft.lastWeek}
              onChange={event =>
                setDraft(previous => ({ ...previous, lastWeek: event.target.checked }))
              }
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Popover.Close>
                <Button size="sm" variant="primary" onClick={() => setApplied(draft)}>
                  应用
                </Button>
              </Popover.Close>
            </div>
          </Popover.Content>
        </Popover.Root>
      </div>
      <Status>当前筛选：{filterSummary(applied)}</Status>
    </div>
  )
}

function PopoverActionsPreview() {
  const [result, setResult] = useState('未操作')

  return (
    <div style={frameStyle}>
      <div>
        <Popover.Root>
          <Popover.Trigger>
            <Button variant="outline">更多操作</Button>
          </Popover.Trigger>
          <Popover.Content style={{ display: 'grid', gap: 6 }}>
            <Popover.Close>
              <Button
                variant="ghost"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => setResult('已复制链接')}
              >
                复制链接
              </Button>
            </Popover.Close>
            <Popover.Close>
              <Button
                variant="ghost"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => setResult('已标记完成')}
              >
                标记完成
              </Button>
            </Popover.Close>
            <Popover.Close>
              <Button
                variant="ghost"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => setResult('已归档')}
              >
                归档
              </Button>
            </Popover.Close>
          </Popover.Content>
        </Popover.Root>
      </div>
      <Status>最近操作：{result}</Status>
    </div>
  )
}

const popoverFilterCode = `
import { useState } from 'react'
import { Button, Checkbox, Popover } from '@weimin96/wiui'

function NotificationFilterPopover() {
  const [applied, setApplied] = useState({ onlyFailed: false, lastWeek: false })
  const [draft, setDraft] = useState({ onlyFailed: false, lastWeek: false })
  const summary = applied.onlyFailed && applied.lastWeek
    ? '仅失败 · 最近 7 天'
    : applied.onlyFailed
      ? '仅失败'
      : applied.lastWeek
        ? '最近 7 天'
        : '全部通知'
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Popover.Root onOpenChange={next => { if (next) setDraft(applied) }}>
        <Popover.Trigger>
          <Button variant="outline">筛选条件</Button>
        </Popover.Trigger>
        <Popover.Content style={{ display: 'grid', gap: 12 }}>
          <Checkbox
            label="仅看失败"
            checked={draft.onlyFailed}
            onChange={event => setDraft(previous => ({ ...previous, onlyFailed: event.target.checked }))}
          />
          <Checkbox
            label="最近 7 天"
            checked={draft.lastWeek}
            onChange={event => setDraft(previous => ({ ...previous, lastWeek: event.target.checked }))}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Popover.Close>
              <Button size="sm" variant="primary" onClick={() => setApplied(draft)}>
                应用
              </Button>
            </Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Root>
      <p>当前筛选：{summary}</p>
    </div>
  )
}
`

const popoverActionsCode = `
import { useState } from 'react'
import { Button, Popover } from '@weimin96/wiui'

function RecordActionsPopover() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Popover.Root>
        <Popover.Trigger>
          <Button variant="outline">更多操作</Button>
        </Popover.Trigger>
        <Popover.Content style={{ display: 'grid', gap: 6 }}>
          <Popover.Close>
            <Button
              variant="ghost"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setResult('已复制链接')}
            >
              复制链接
            </Button>
          </Popover.Close>
          <Popover.Close>
            <Button
              variant="ghost"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setResult('已标记完成')}
            >
              标记完成
            </Button>
          </Popover.Close>
          <Popover.Close>
            <Button
              variant="ghost"
              style={{ width: '100%', justifyContent: 'flex-start' }}
              onClick={() => setResult('已归档')}
            >
              归档
            </Button>
          </Popover.Close>
        </Popover.Content>
      </Popover.Root>
      <p>最近操作：{result}</p>
    </div>
  )
}
`

/* ---------- Drawer ---------- */

function DrawerRightPreview() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('通知服务')
  const [saved, setSaved] = useState('通知服务')
  const [lastAction, setLastAction] = useState('未操作')

  return (
    <div style={frameStyle}>
      <div>
        <Drawer.Root
          side="right"
          open={open}
          onOpenChange={next => {
            setOpen(next)
            if (next) {
              setDraft(saved)
              setLastAction('已打开')
            }
          }}
        >
          <Drawer.Trigger>
            <Button variant="outline">查看实例详情</Button>
          </Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>实例详情</Drawer.Title>
              <Drawer.Close>
                <IconButton aria-label="关闭详情">×</IconButton>
              </Drawer.Close>
            </Drawer.Header>
            <Drawer.Body>
              <Stack gap="md">
                <Description
                  columns={2}
                  items={[
                    { key: 'id', label: '实例 ID', value: 'notify-01' },
                    { key: 'region', label: '区域', value: '华东' },
                    { key: 'status', label: '状态', value: '运行中' },
                    { key: 'version', label: '版本', value: 'v2.8.1' },
                  ]}
                />
                <div style={fieldStyle}>
                  <label htmlFor="demo-drawer-instance-label" style={labelStyle}>
                    实例标签
                  </label>
                  <Input
                    id="demo-drawer-instance-label"
                    value={draft}
                    onChange={event => setDraft(event.target.value)}
                  />
                </div>
              </Stack>
            </Drawer.Body>
            <Drawer.Footer>
              <Drawer.Close>
                <Button variant="outline">取消</Button>
              </Drawer.Close>
              <Drawer.Close>
                <Button
                  variant="primary"
                  onClick={() => {
                    const next = draft.trim() || '未命名实例'
                    setSaved(next)
                    setDraft(next)
                    setLastAction('已保存')
                  }}
                >
                  保存
                </Button>
              </Drawer.Close>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Root>
      </div>
      <Status>
        当前标签：{saved} · 最近操作：{lastAction}
      </Status>
    </div>
  )
}

type ExportScope = {
  logs: boolean
  assets: boolean
}

function exportScopeLabel(scope: ExportScope) {
  if (scope.logs && scope.assets) return '日志与附件'
  if (scope.logs) return '仅日志'
  if (scope.assets) return '仅附件'
  return '未选择'
}

function DrawerBottomPreview() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ExportScope>({ logs: true, assets: false })
  const [selected, setSelected] = useState<ExportScope>({ logs: true, assets: false })
  const [lastAction, setLastAction] = useState('未操作')

  return (
    <div style={frameStyle}>
      <div>
        <Drawer.Root
          side="bottom"
          open={open}
          onOpenChange={next => {
            setOpen(next)
            if (next) {
              setDraft(selected)
              setLastAction('已打开')
            }
          }}
        >
          <Drawer.Trigger>
            <Button variant="outline">选择导出内容</Button>
          </Drawer.Trigger>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>导出构建日志</Drawer.Title>
              <Drawer.Close>
                <IconButton aria-label="关闭导出选项">×</IconButton>
              </Drawer.Close>
            </Drawer.Header>
            <Drawer.Body>
              <Stack gap="sm">
                <Checkbox
                  label="包含运行日志"
                  checked={draft.logs}
                  onChange={event =>
                    setDraft(previous => ({ ...previous, logs: event.target.checked }))
                  }
                />
                <Checkbox
                  label="包含附件"
                  checked={draft.assets}
                  onChange={event =>
                    setDraft(previous => ({ ...previous, assets: event.target.checked }))
                  }
                />
              </Stack>
            </Drawer.Body>
            <Drawer.Footer>
              <Drawer.Close>
                <Button variant="outline">取消</Button>
              </Drawer.Close>
              <Drawer.Close>
                <Button
                  variant="primary"
                  disabled={!draft.logs && !draft.assets}
                  onClick={() => {
                    setSelected(draft)
                    setLastAction(`导出 ${exportScopeLabel(draft)}`)
                  }}
                >
                  导出
                </Button>
              </Drawer.Close>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Root>
      </div>
      <Status>
        导出范围：{exportScopeLabel(selected)} · 最近操作：{lastAction}
      </Status>
    </div>
  )
}

const drawerRightCode = `
import { useState } from 'react'
import { Button, Description, Drawer, IconButton, Input, Stack } from '@weimin96/wiui'

function InstanceDrawer() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('通知服务')
  const [saved, setSaved] = useState('通知服务')
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Drawer.Root
        side="right"
        open={open}
        onOpenChange={next => {
          setOpen(next)
          if (next) {
            setDraft(saved)
            setLastAction('已打开')
          }
        }}
      >
        <Drawer.Trigger>
          <Button variant="outline">查看实例详情</Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>实例详情</Drawer.Title>
            <Drawer.Close>
              <IconButton aria-label="关闭详情">×</IconButton>
            </Drawer.Close>
          </Drawer.Header>
          <Drawer.Body>
            <Stack gap="md">
              <Description
                columns={2}
                items={[
                  { key: 'id', label: '实例 ID', value: 'notify-01' },
                  { key: 'region', label: '区域', value: '华东' },
                  { key: 'status', label: '状态', value: '运行中' },
                  { key: 'version', label: '版本', value: 'v2.8.1' },
                ]}
              />
              <label style={{ display: 'grid', gap: 6 }}>
                实例标签
                <Input value={draft} onChange={event => setDraft(event.target.value)} />
              </label>
            </Stack>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close>
              <Button variant="outline">取消</Button>
            </Drawer.Close>
            <Drawer.Close>
              <Button
                variant="primary"
                onClick={() => {
                  const next = draft.trim() || '未命名实例'
                  setSaved(next)
                  setDraft(next)
                  setLastAction('已保存')
                }}
              >
                保存
              </Button>
            </Drawer.Close>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
      <p>当前标签：{saved} · 最近操作：{lastAction}</p>
    </div>
  )
}
`

const drawerBottomCode = `
import { useState } from 'react'
import { Button, Checkbox, Drawer, IconButton, Stack } from '@weimin96/wiui'

type ExportScope = { logs: boolean; assets: boolean }

function scopeLabel(scope: ExportScope) {
  if (scope.logs && scope.assets) return '日志与附件'
  if (scope.logs) return '仅日志'
  if (scope.assets) return '仅附件'
  return '未选择'
}

function ExportDrawer() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ExportScope>({ logs: true, assets: false })
  const [selected, setSelected] = useState<ExportScope>({ logs: true, assets: false })
  const [lastAction, setLastAction] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Drawer.Root
        side="bottom"
        open={open}
        onOpenChange={next => {
          setOpen(next)
          if (next) {
            setDraft(selected)
            setLastAction('已打开')
          }
        }}
      >
        <Drawer.Trigger>
          <Button variant="outline">选择导出内容</Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>导出构建日志</Drawer.Title>
            <Drawer.Close>
              <IconButton aria-label="关闭导出选项">×</IconButton>
            </Drawer.Close>
          </Drawer.Header>
          <Drawer.Body>
            <Stack gap="sm">
              <Checkbox
                label="包含运行日志"
                checked={draft.logs}
                onChange={event => setDraft(previous => ({ ...previous, logs: event.target.checked }))}
              />
              <Checkbox
                label="包含附件"
                checked={draft.assets}
                onChange={event => setDraft(previous => ({ ...previous, assets: event.target.checked }))}
              />
            </Stack>
          </Drawer.Body>
          <Drawer.Footer>
            <Drawer.Close>
              <Button variant="outline">取消</Button>
            </Drawer.Close>
            <Drawer.Close>
              <Button
                variant="primary"
                disabled={!draft.logs && !draft.assets}
                onClick={() => {
                  setSelected(draft)
                  setLastAction('导出 ' + scopeLabel(draft))
                }}
              >
                导出
              </Button>
            </Drawer.Close>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
      <p>导出范围：{scopeLabel(selected)} · 最近操作：{lastAction}</p>
    </div>
  )
}
`

/* ---------- AlertDialog ---------- */

function AlertDialogDeletePreview() {
  const [result, setResult] = useState('未操作')

  return (
    <div style={frameStyle}>
      <div>
        <AlertDialog.Root
          onOpenChange={(next, detail) => {
            if (!next && detail.reason === 'escape') setResult('已取消删除')
          }}
        >
          <AlertDialog.Trigger>
            <Button variant="danger">删除项目</Button>
          </AlertDialog.Trigger>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>删除「发布日志」？</AlertDialog.Title>
            </AlertDialog.Header>
            <AlertDialog.Description>
              项目内的 24 条记录会一并移除，无法恢复。
            </AlertDialog.Description>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>
                <Button onClick={() => setResult('已取消删除')}>保留项目</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action>
                <Button variant="danger" onClick={() => setResult('已删除「发布日志」')}>
                  删除
                </Button>
              </AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </div>
      <Status>最近结果：{result}</Status>
    </div>
  )
}

function AlertDialogPublishPreview() {
  const [result, setResult] = useState('未操作')

  return (
    <div style={frameStyle}>
      <div>
        <AlertDialog.Root
          onOpenChange={(next, detail) => {
            if (!next && detail.reason === 'escape') setResult('已取消发布')
          }}
        >
          <AlertDialog.Trigger>
            <Button variant="primary">发布变更</Button>
          </AlertDialog.Trigger>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>发布 3 项配置变更？</AlertDialog.Title>
            </AlertDialog.Header>
            <AlertDialog.Description>
              变更将立即在预发布环境生效。
            </AlertDialog.Description>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>
                <Button onClick={() => setResult('已取消发布')}>返回检查</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action>
                <Button variant="primary" onClick={() => setResult('已发布 3 项变更')}>
                  确认发布
                </Button>
              </AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </div>
      <Status>最近结果：{result}</Status>
    </div>
  )
}

const alertDialogDeleteCode = `
import { useState } from 'react'
import { AlertDialog, Button } from '@weimin96/wiui'

function DeleteProjectDialog() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <AlertDialog.Root
        onOpenChange={(next, detail) => {
          if (!next && detail.reason === 'escape') setResult('已取消删除')
        }}
      >
        <AlertDialog.Trigger>
          <Button variant="danger">删除项目</Button>
        </AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>删除「发布日志」？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>
            项目内的 24 条记录会一并移除，无法恢复。
          </AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button onClick={() => setResult('已取消删除')}>保留项目</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button variant="danger" onClick={() => setResult('已删除「发布日志」')}>
                删除
              </Button>
            </AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
      <p>最近结果：{result}</p>
    </div>
  )
}
`

const alertDialogPublishCode = `
import { useState } from 'react'
import { AlertDialog, Button } from '@weimin96/wiui'

function PublishChangesDialog() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <AlertDialog.Root
        onOpenChange={(next, detail) => {
          if (!next && detail.reason === 'escape') setResult('已取消发布')
        }}
      >
        <AlertDialog.Trigger>
          <Button variant="primary">发布变更</Button>
        </AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>发布 3 项配置变更？</AlertDialog.Title>
          </AlertDialog.Header>
          <AlertDialog.Description>
            变更将立即在预发布环境生效。
          </AlertDialog.Description>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>
              <Button onClick={() => setResult('已取消发布')}>返回检查</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button variant="primary" onClick={() => setResult('已发布 3 项变更')}>
                确认发布
              </Button>
            </AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
      <p>最近结果：{result}</p>
    </div>
  )
}
`

/* ---------- ContextMenu ---------- */

function ContextMenuFilePreview() {
  const [result, setResult] = useState('未操作')

  return (
    <div style={frameStyle}>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            role="group"
            aria-label="notify.config.ts，按 Shift+F10 打开操作菜单"
            style={{
              display: 'grid',
              gap: 4,
              padding: '14px 16px',
              border: '1px dashed var(--wii-border-strong)',
              borderRadius: 'var(--wii-radius-container)',
              background: 'var(--wii-surface)',
              cursor: 'context-menu',
            }}
          >
            <strong>notify.config.ts</strong>
            <span style={subtleTextStyle}>右键或按 Shift+F10 打开菜单</span>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setResult('已打开 notify.config.ts')}>打开</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setResult('已复制文件路径')}>复制路径</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item danger onSelect={() => setResult('已删除 notify.config.ts')}>
            删除
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <Status>最近操作：{result}</Status>
    </div>
  )
}

function ContextMenuBatchPreview() {
  const [result, setResult] = useState('未操作')

  return (
    <div style={frameStyle}>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            role="group"
            aria-label="3 个已选项目，按 Shift+F10 打开操作菜单"
            style={{
              display: 'grid',
              gap: 4,
              padding: '14px 16px',
              border: '1px dashed var(--wii-border-strong)',
              borderRadius: 'var(--wii-radius-container)',
              background: 'var(--wii-surface)',
              cursor: 'context-menu',
            }}
          >
            <strong>已选择 3 项</strong>
            <span style={subtleTextStyle}>右键或按 Shift+F10 打开菜单</span>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setResult('已导出 3 项')}>导出所选</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setResult('已移入归档')}>移入归档</ContextMenu.Item>
          <ContextMenu.Item disabled>添加到分组</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item onSelect={() => setResult('已取消选择')}>取消选择</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <Status>最近操作：{result}</Status>
    </div>
  )
}

const contextMenuFileCode = `
import { useState } from 'react'
import { ContextMenu } from '@weimin96/wiui'

function FileContextMenu() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            role="group"
            aria-label="notify.config.ts，按 Shift+F10 打开操作菜单"
            style={{ padding: '14px 16px', border: '1px dashed var(--wii-border-strong)', borderRadius: 12 }}
          >
            <strong>notify.config.ts</strong>
            <div>右键或按 Shift+F10 打开菜单</div>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setResult('已打开 notify.config.ts')}>打开</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setResult('已复制文件路径')}>复制路径</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item danger onSelect={() => setResult('已删除 notify.config.ts')}>
            删除
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <p>最近操作：{result}</p>
    </div>
  )
}
`

const contextMenuBatchCode = `
import { useState } from 'react'
import { ContextMenu } from '@weimin96/wiui'

function BatchContextMenu() {
  const [result, setResult] = useState('未操作')
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <div
            tabIndex={0}
            role="group"
            aria-label="3 个已选项目，按 Shift+F10 打开操作菜单"
            style={{ padding: '14px 16px', border: '1px dashed var(--wii-border-strong)', borderRadius: 12 }}
          >
            <strong>已选择 3 项</strong>
            <div>右键或按 Shift+F10 打开菜单</div>
          </div>
        </ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onSelect={() => setResult('已导出 3 项')}>导出所选</ContextMenu.Item>
          <ContextMenu.Item onSelect={() => setResult('已移入归档')}>移入归档</ContextMenu.Item>
          <ContextMenu.Item disabled>添加到分组</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item onSelect={() => setResult('已取消选择')}>取消选择</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Root>
      <p>最近操作：{result}</p>
    </div>
  )
}
`

/* ---------- Registry ---------- */

function pickCode(codes: Record<string, string>, variant: string, fallback: string): string {
  return codes[variant] ?? codes[fallback] ?? ''
}

function alertKindFor(variant: string): AlertKind {
  if (variant === 'success' || variant === 'warning' || variant === 'danger') return variant
  return 'info'
}

function resultKindFor(variant: string): ResultKind {
  if (variant === 'warning' || variant === 'error') return variant
  return 'success'
}

const alertCodes: Record<AlertKind, string> = {
  info: alertInfoCode,
  success: alertSuccessCode,
  warning: alertWarningCode,
  danger: alertDangerCode,
}

export const uiDisplayDemos: DemoRegistry = {
  Tooltip: {
    summary: '为按钮、快捷键或图标操作补充次级提示。',
    variants: [
      { id: 'hover', label: '悬停复制' },
      { id: 'focus', label: '聚焦说明' },
      { id: 'placement', label: '边缘与滚动定位' },
    ],
    render: variant =>
      variant === 'placement' ? <TooltipPlacementPreview key="placement" /> : variant === 'focus' ? (
        <TooltipFocusPreview key="focus" />
      ) : (
        <TooltipHoverPreview key="hover" />
      ),
    code: variant => (variant === 'placement' ? tooltipPlacementCode : variant === 'focus' ? tooltipFocusCode : tooltipHoverCode),
  },
  Card: {
    summary: '承载单个对象的摘要、状态与主要操作。',
    variants: [
      { id: 'select', label: '可选卡片' },
      { id: 'menu', label: '卡片菜单' },
    ],
    render: variant =>
      variant === 'menu' ? (
        <CardMenuPreview key="menu" />
      ) : (
        <CardSelectablePreview key="select" />
      ),
    code: variant => (variant === 'menu' ? cardMenuCode : cardSelectableCode),
  },
  Badge: {
    summary: '在列表或详情中标记状态、计数与类别。',
    variants: [
      { id: 'status', label: '状态标记' },
      { id: 'meta', label: '元信息' },
    ],
    render: variant =>
      variant === 'meta' ? <BadgeMetaPreview key="meta" /> : <BadgeStatusPreview key="status" />,
    code: variant => (variant === 'meta' ? badgeMetaCode : badgeStatusCode),
    compact: true,
  },
  Tag: {
    summary: '展示可筛选、可移除或带语义色的轻量标签。',
    variants: [
      { id: 'removable', label: '可移除标签' },
      { id: 'tones', label: '语义色' },
    ],
    render: variant =>
      variant === 'tones' ? (
        <TagTonesPreview key="tones" />
      ) : (
        <TagRemovablePreview key="removable" />
      ),
    code: variant => (variant === 'tones' ? tagTonesCode : tagRemovableCode),
    compact: true,
  },
  Avatar: {
    summary: '展示头像，并在缺图时回退到姓名首字。',
    variants: [
      { id: 'sizes', label: '尺寸' },
      { id: 'fallback', label: '缺图回退' },
      { id: 'icon', label: '图标头像' },
    ],
    render: variant =>
      variant === 'icon' ? <AvatarIconPreview /> : variant === 'fallback' ? (
        <AvatarFallbackPreview key="fallback" />
      ) : (
        <AvatarSizesPreview key="sizes" />
      ),
    code: variant => variant === 'icon'
      ? `<Stack direction="horizontal" align="center" gap="sm">\n  <Avatar alt="工作设备" fallback={<span>◫</span>} size="md" shape="rounded" decorative />\n  <strong>工作设备</strong>\n</Stack>`
      : variant === 'fallback' ? avatarFallbackCode : avatarSizesCode,
    compact: true,
  },
  Statistic: {
    summary: '展示关键指标、变化幅度与统计口径。',
    variants: [
      { id: 'overview', label: '周期切换' },
      { id: 'target', label: '目标对比' },
    ],
    render: variant =>
      variant === 'target' ? (
        <StatisticTargetPreview key="target" />
      ) : (
        <StatisticOverviewPreview key="overview" />
      ),
    code: variant => (variant === 'target' ? statisticTargetCode : statisticOverviewCode),
  },
  Description: {
    summary: '以标签与值展示对象的只读属性。',
    variants: [
      { id: 'two', label: '两列' },
      { id: 'wide', label: '三列跨列' },
    ],
    render: variant =>
      variant === 'wide' ? (
        <DescriptionWidePreview key="wide" />
      ) : (
        <DescriptionTwoPreview key="two" />
      ),
    code: variant => (variant === 'wide' ? descriptionWideCode : descriptionTwoCode),
  },
  Alert: {
    summary: '在页面内呈现需要留意的状态、结果或风险。',
    variants: [
      { id: 'info', label: '信息' },
      { id: 'success', label: '成功' },
      { id: 'warning', label: '警告' },
      { id: 'danger', label: '危险' },
    ],
    render: variant => {
      const kind = alertKindFor(variant)
      return <AlertPreview key={kind} kind={kind} />
    },
    code: variant => pickCode(alertCodes, variant, 'info'),
  },
  Progress: {
    summary: '展示任务进度或未知总量的进行中状态。',
    variants: [
      { id: 'active', label: '上传中' },
      { id: 'indeterminate', label: '等待统计' },
      { id: 'complete', label: '已完成' },
    ],
    render: variant =>
      variant === 'indeterminate' ? (
        <ProgressIndeterminatePreview key="indeterminate" />
      ) : variant === 'complete' ? (
        <ProgressCompletePreview key="complete" />
      ) : (
        <ProgressActivePreview key="active" />
      ),
    code: variant =>
      variant === 'indeterminate'
        ? progressIndeterminateCode
        : variant === 'complete'
          ? progressCompleteCode
          : progressActiveCode,
  },
  Skeleton: {
    summary: '在内容返回前保留稳定的布局占位。',
    variants: [
      { id: 'card', label: '卡片' },
      { id: 'list', label: '列表' },
    ],
    render: variant => (
      <SkeletonPreview
        key={variant === 'list' ? 'list' : 'card'}
        mode={variant === 'list' ? 'list' : 'card'}
      />
    ),
    code: variant => (variant === 'list' ? skeletonListCode : skeletonCardCode),
  },
  Spinner: {
    summary: '表示短暂的等待或加载过程。',
    variants: [
      { id: 'sizes', label: '尺寸' },
      { id: 'controlled', label: '加载开关' },
    ],
    render: variant =>
      variant === 'controlled' ? (
        <SpinnerControlledPreview key="controlled" />
      ) : (
        <SpinnerSizesPreview key="sizes" />
      ),
    code: variant => (variant === 'controlled' ? spinnerControlledCode : spinnerSizesCode),
    compact: true,
  },
  Empty: {
    summary: '说明没有内容的原因并给出下一步操作。',
    variants: [
      { id: 'initial', label: '初次为空' },
      { id: 'filtered', label: '筛选无结果' },
      { id: 'error', label: '加载失败' },
    ],
    render: variant =>
      variant === 'filtered' ? (
        <EmptyFilteredPreview key="filtered" />
      ) : variant === 'error' ? (
        <EmptyErrorPreview key="error" />
      ) : (
        <EmptyInitialPreview key="initial" />
      ),
    code: variant =>
      variant === 'filtered'
        ? emptyFilteredCode
        : variant === 'error'
          ? emptyErrorCode
          : emptyInitialCode,
  },
  Result: {
    summary: '呈现流程结束后的结果、原因与后续操作。',
    variants: [
      { id: 'success', label: '成功' },
      { id: 'warning', label: '部分完成' },
      { id: 'error', label: '失败' },
    ],
    render: variant => {
      const kind = resultKindFor(variant)
      return <ResultPreview key={kind} kind={kind} />
    },
    code: variant =>
      variant === 'warning'
        ? resultWarningCode
        : variant === 'error'
          ? resultErrorCode
          : resultSuccessCode,
  },
  Breadcrumb: {
    summary: '展示当前页面的层级位置并支持返回上级。',
    variants: [
      { id: 'slash', label: '斜杠分隔' },
      { id: 'chevron', label: '箭头分隔' },
    ],
    render: variant =>
      variant === 'chevron' ? (
        <BreadcrumbPreview key="chevron" separator="›" />
      ) : (
        <BreadcrumbPreview key="slash" separator="/" />
      ),
    code: variant => (variant === 'chevron' ? breadcrumbChevronCode : breadcrumbSlashCode),
    compact: true,
  },
  Pagination: {
    summary: '在多页数据间导航，并明确当前页。',
    variants: [
      { id: 'first', label: '首页边界' },
      { id: 'middle', label: '中段窗口' },
    ],
    render: variant =>
      variant === 'middle' ? (
        <PaginationPreview
          key="middle"
          initialPage={6}
          totalPages={12}
          totalItems={96}
          pageSize={8}
        />
      ) : (
        <PaginationPreview
          key="first"
          initialPage={1}
          totalPages={6}
          totalItems={48}
          pageSize={8}
        />
      ),
    code: variant => (variant === 'middle' ? paginationMiddleCode : paginationFirstCode),
    compact: true,
  },
  Menu: {
    summary: '在一组操作或排序选项中进行选择。',
    variants: [
      { id: 'actions', label: '操作菜单' },
      { id: 'sort', label: '排序菜单' },
    ],
    render: variant =>
      variant === 'sort' ? (
        <MenuPreview key="sort" mode="sort" />
      ) : (
        <MenuPreview key="actions" mode="actions" />
      ),
    code: variant => (variant === 'sort' ? menuSortCode : menuActionsCode),
  },
  Stack: {
    summary: '控制一维子元素的排列方向、间距与对齐。',
    variants: [
      { id: 'vertical', label: '纵向表单' },
      { id: 'horizontal', label: '横向筛选' },
    ],
    render: variant =>
      variant === 'horizontal' ? (
        <StackHorizontalPreview key="horizontal" />
      ) : (
        <StackVerticalPreview key="vertical" />
      ),
    code: variant => (variant === 'horizontal' ? stackHorizontalCode : stackVerticalCode),
  },
  Grid: {
    summary: '以固定列数或最小列宽组织二维内容。',
    variants: [
      { id: 'fixed', label: '固定三列' },
      { id: 'auto', label: '自适应列' },
    ],
    render: variant =>
      variant === 'auto' ? (
        <GridPreview key="auto" mode="auto" />
      ) : (
        <GridPreview key="fixed" mode="fixed" />
      ),
    code: variant => (variant === 'auto' ? gridAutoCode : gridFixedCode),
  },
  ScrollArea: {
    summary: '在有限高度内滚动查看长内容，并在边缘提示可滚动区域。',
    variants: [
      { id: 'records', label: '发布记录' },
      { id: 'notes', label: '长说明' },
    ],
    render: variant =>
      variant === 'notes' ? (
        <ScrollAreaNotesPreview key="notes" />
      ) : (
        <ScrollAreaRecordsPreview key="records" />
      ),
    code: variant => (variant === 'notes' ? scrollAreaNotesCode : scrollAreaRecordsCode),
  },
  Separator: {
    summary: '分隔相邻的内容组或工具栏信息。',
    variants: [
      { id: 'horizontal', label: '水平分隔' },
      { id: 'vertical', label: '垂直分隔' },
    ],
    render: variant =>
      variant === 'vertical' ? (
        <SeparatorVerticalPreview key="vertical" />
      ) : (
        <SeparatorHorizontalPreview key="horizontal" />
      ),
    code: variant => (variant === 'vertical' ? separatorVerticalCode : separatorHorizontalCode),
    compact: true,
  },
  Table: {
    summary: '以行列对齐展示多字段数据并支持比较；宽表在顶部镜像横向滚动条。',
    variants: [
      { id: 'overview', label: '基础表格' },
      { id: 'sortable', label: '按列排序' },
      { id: 'wide', label: '宽表顶部滚动' },
    ],
    render: variant =>
      variant === 'sortable' ? (
        <TableSortablePreview key="sortable" />
      ) : variant === 'wide' ? (
        <TableWidePreview key="wide" />
      ) : (
        <TableOverviewPreview key="overview" />
      ),
    code: variant =>
      variant === 'sortable'
        ? tableSortableCode
        : variant === 'wide'
          ? tableWideCode
          : tableOverviewCode,
  },
  HoverCard: {
    summary: '在悬停或聚焦时展示对象的补充摘要与操作。',
    variants: [
      { id: 'profile', label: '成员名片' },
      { id: 'release', label: '发布摘要' },
    ],
    render: variant =>
      variant === 'release' ? (
        <HoverCardReleasePreview key="release" />
      ) : (
        <HoverCardProfilePreview key="profile" />
      ),
    code: variant => (variant === 'release' ? hoverCardReleaseCode : hoverCardProfileCode),
  },
  Popover: {
    summary: '点击触发器后展示可交互的浮层内容。',
    variants: [
      { id: 'filter', label: '筛选面板' },
      { id: 'actions', label: '快捷操作' },
    ],
    render: variant =>
      variant === 'actions' ? (
        <PopoverActionsPreview key="actions" />
      ) : (
        <PopoverFilterPreview key="filter" />
      ),
    code: variant => (variant === 'actions' ? popoverActionsCode : popoverFilterCode),
  },
  Drawer: {
    summary: '从屏幕边缘打开保留部分上下文的辅助面板。',
    variants: [
      { id: 'right', label: '右侧详情' },
      { id: 'bottom', label: '底部导出' },
    ],
    render: variant =>
      variant === 'bottom' ? (
        <DrawerBottomPreview key="bottom" />
      ) : (
        <DrawerRightPreview key="right" />
      ),
    code: variant => (variant === 'bottom' ? drawerBottomCode : drawerRightCode),
  },
  AlertDialog: {
    summary: '在重要或破坏性操作前要求明确确认。',
    variants: [
      { id: 'delete', label: '删除确认' },
      { id: 'publish', label: '发布确认' },
    ],
    render: variant =>
      variant === 'publish' ? (
        <AlertDialogPublishPreview key="publish" />
      ) : (
        <AlertDialogDeletePreview key="delete" />
      ),
    code: variant => (variant === 'publish' ? alertDialogPublishCode : alertDialogDeleteCode),
  },
  ContextMenu: {
    summary: '在指针位置或键盘焦点附近提供对象级操作。',
    variants: [
      { id: 'file', label: '文件菜单' },
      { id: 'batch', label: '批量菜单' },
    ],
    render: variant =>
      variant === 'batch' ? (
        <ContextMenuBatchPreview key="batch" />
      ) : (
        <ContextMenuFilePreview key="file" />
      ),
    code: variant => (variant === 'batch' ? contextMenuBatchCode : contextMenuFileCode),
  },
}

export default uiDisplayDemos
