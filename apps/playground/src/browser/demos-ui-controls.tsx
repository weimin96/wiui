import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import {
  Button,
  ButtonGroup,
  Checkbox,
  ColorPicker,
  Combobox,
  DatePicker,
  FileUpload,
  FilterBar,
  Form,
  IconButton,
  Input,
  NativeSelect,
  Link,
  Radio,
  Select,
  Slider,
  SplitButton,
  Switch,
  Textarea,
  TimePicker,
  TreeSelect,
  type ComboboxOption,
  type FilterChip,
  type SelectOption,
  type TreeNode,
} from '@weimin96/wiui'
import { RotateCw, Star, Trash2 } from 'lucide-react'
import type { DemoRegistry } from './types.js'

const stackStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  width: '100%',
  maxWidth: 360,
}

const fieldStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  width: '100%',
  maxWidth: 320,
}

const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
}

const labelStyle: CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
}

const statusStyle: CSSProperties = {
  color: 'var(--wii-muted)',
  fontSize: 12,
}

const errorStyle: CSSProperties = {
  color: 'var(--wii-danger)',
  fontSize: 12,
  margin: 0,
}

function wait(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms)
  })
}

function Status({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <span id={id} role="status" style={statusStyle}>
      {children}
    </span>
  )
}

/* ---------- Button ---------- */

function ButtonDemo({ variant }: { variant: string }) {
  const [count, setCount] = useState(0)
  const [filtered, setFiltered] = useState(false)
  const [refreshes, setRefreshes] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [drafts, setDrafts] = useState(3)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  if (variant === 'outline') {
    return (
      <div style={rowStyle}>
        <Button variant="outline" onClick={() => setCount(c => c + 1)}>
          导出记录
        </Button>
        <Button variant="secondary" pressed={filtered} onClick={() => setFiltered(v => !v)}>仅近期</Button>
        <Button variant="ghost" disabled={count === 0} onClick={() => setCount(0)}>重置统计</Button>
        <Status>已导出 {count} 次{filtered ? ' · 仅近期' : ''}</Status>
        <Button variant="outline" feedback="rotate" loading={refreshing} disabled={refreshing} spinnerDelay={0} onClick={() => {
          setRefreshing(true)
          void wait(20).then(() => { setRefreshes(n => n + 1); setRefreshing(false) })
        }}>
          <RotateCw size={14} data-wii-feedback-icon="" />刷新记录
        </Button>
        <Status>刷新 {refreshes} 次</Status>
      </div>
    )
  }
  if (variant === 'danger') {
    return (
      <div style={rowStyle}>
        <Button variant="danger" disabled={drafts === 0} onClick={() => setDrafts(d => d - 1)}>
          删除草稿
        </Button>
        <Status>{drafts === 0 ? '草稿已清空' : `剩余 ${drafts} 条草稿`}</Status>
      </div>
    )
  }
  if (variant === 'loading') {
    return (
      <div style={rowStyle}>
        <Button
          variant="primary"
          loading={saving}
          onClick={() => {
            setSaving(true)
            setSaved(false)
            void wait(900).then(() => {
              setSaving(false)
              setSaved(true)
            })
          }}
        >
          保存
        </Button>
        <Status>{saving ? '保存中…' : saved ? '已保存' : '待保存'}</Status>
      </div>
    )
  }
  return (
    <div style={rowStyle}>
      <Button variant="primary" onClick={() => setCount(c => c + 1)}>
        新建任务
      </Button>
      <Status>已创建 {count} 个任务</Status>
    </div>
  )
}

function buttonCode(variant: string): string {
  if (variant === 'outline') {
    return `import { RotateCw } from 'lucide-react'

function Example() {
  const [count, setCount] = useState(0)
  const [filtered, setFiltered] = useState(false)
  const [refreshes, setRefreshes] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="outline" onClick={() => setCount(c => c + 1)}>导出记录</Button>
      <Button variant="secondary" pressed={filtered} onClick={() => setFiltered(v => !v)}>仅近期</Button>
      <Button variant="ghost" disabled={count === 0} onClick={() => setCount(0)}>重置统计</Button>
      <span>已导出 {count} 次{filtered ? ' · 仅近期' : ''}</span>
      <Button variant="outline" feedback="rotate" loading={refreshing} disabled={refreshing} spinnerDelay={0} onClick={async () => {
        setRefreshing(true)
        await new Promise(resolve => setTimeout(resolve, 20))
        setRefreshes(n => n + 1)
        setRefreshing(false)
      }}>
        <RotateCw size={14} data-wii-feedback-icon="" />刷新记录
      </Button>
      <span>刷新 {refreshes} 次</span>
    </div>
  )
}`
  }
  if (variant === 'danger') {
    return `function Example() {
  const [drafts, setDrafts] = useState(3)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="danger" disabled={drafts === 0} onClick={() => setDrafts(d => d - 1)}>删除草稿</Button>
      <span>{drafts === 0 ? '草稿已清空' : '剩余 ' + drafts + ' 条草稿'}</span>
    </div>
  )
}`
  }
  if (variant === 'loading') {
    return `function Example() {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    await new Promise(resolve => setTimeout(resolve, 900))
    setSaving(false)
    setSaved(true)
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="primary" loading={saving} onClick={() => void handleSave()}>保存</Button>
      <span>{saving ? '保存中…' : saved ? '已保存' : '待保存'}</span>
    </div>
  )
}`
  }
  return `function Example() {
  const [count, setCount] = useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Button variant="primary" onClick={() => setCount(c => c + 1)}>新建任务</Button>
      <span>已创建 {count} 个任务</span>
    </div>
  )
}`
}

/* ---------- IconButton ---------- */

function IconButtonDemo({ variant }: { variant: string }) {
  const [favorited, setFavorited] = useState(false)
  const [refreshes, setRefreshes] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [items, setItems] = useState(3)

  if (variant === 'outline') {
    return (
      <div style={rowStyle}>
        <IconButton variant="outline" aria-label="刷新列表" feedback="rotate" onClick={() => setRefreshes(n => n + 1)}>
          <RotateCw size={16} data-wii-feedback-icon="" />
        </IconButton>
        <IconButton variant="outline" aria-label="后台刷新" feedback="rotate" loading={refreshing} disabled={refreshing} spinnerDelay={0} onClick={() => {
          setRefreshing(true)
          void wait(900).then(() => { setRefreshing(false); setRefreshes(n => n + 1) })
        }}><RotateCw size={16} data-wii-feedback-icon="" /></IconButton>
        <Status>已刷新 {refreshes} 次</Status>
      </div>
    )
  }
  if (variant === 'danger') {
    return (
      <div style={rowStyle}>
        <IconButton
          variant="danger"
          aria-label="删除条目"
          disabled={items === 0}
          onClick={() => setItems(n => n - 1)}
        >
          <Trash2 size={16} />
        </IconButton>
        <Status>{items === 0 ? '条目已删除' : `剩余 ${items} 个条目`}</Status>
      </div>
    )
  }
  return (
    <div style={rowStyle}>
      <IconButton
        variant="ghost"
        aria-label={favorited ? '取消收藏' : '收藏'}
        onClick={() => setFavorited(v => !v)}
      >
        <Star size={16} fill={favorited ? 'currentColor' : 'none'} />
      </IconButton>
      <Status>{favorited ? '已收藏' : '未收藏'}</Status>
    </div>
  )
}

function iconButtonCode(variant: string): string {
  if (variant === 'outline') {
    return `import { RotateCw } from 'lucide-react'

function Example() {
  const [refreshes, setRefreshes] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <IconButton variant="outline" aria-label="刷新列表" feedback="rotate" onClick={() => setRefreshes(n => n + 1)}>
        <RotateCw size={16} data-wii-feedback-icon="" />
      </IconButton>
      <IconButton variant="outline" aria-label="后台刷新" feedback="rotate" loading={refreshing} disabled={refreshing} spinnerDelay={0} onClick={async () => {
        setRefreshing(true)
        await new Promise(resolve => setTimeout(resolve, 900))
        setRefreshing(false)
        setRefreshes(n => n + 1)
      }}><RotateCw size={16} data-wii-feedback-icon="" /></IconButton>
      <span>已刷新 {refreshes} 次</span>
    </div>
  )
}`
  }
  if (variant === 'danger') {
    return `import { Trash2 } from 'lucide-react'

function Example() {
  const [items, setItems] = useState(3)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <IconButton
        variant="danger"
        aria-label="删除条目"
        disabled={items === 0}
        onClick={() => setItems(n => n - 1)}
      >
        <Trash2 size={16} />
      </IconButton>
      <span>{items === 0 ? '条目已删除' : '剩余 ' + items + ' 个条目'}</span>
    </div>
  )
}`
  }
  return `import { Star } from 'lucide-react'

function Example() {
  const [favorited, setFavorited] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <IconButton
        aria-label={favorited ? '取消收藏' : '收藏'}
        onClick={() => setFavorited(v => !v)}
      >
        <Star size={16} fill={favorited ? 'currentColor' : 'none'} />
      </IconButton>
      <span>{favorited ? '已收藏' : '未收藏'}</span>
    </div>
  )
}`
}

/* ---------- Input ---------- */

function InputDemo({ variant }: { variant: string }) {
  const uid = useId()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('wii@')
  const [confirmed, setConfirmed] = useState(0)

  if (variant === 'shape') {
    return (
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-rounded`} style={labelStyle}>面板输入</label>
        <Input id={`${uid}-rounded`} shape="rounded" placeholder="输入名称" />
        <label htmlFor={`${uid}-affixed`} style={labelStyle}>带操作输入</label>
        <Input id={`${uid}-affixed`} shape="rounded" type="password" showPasswordToggle defaultValue="sample" />
        <label htmlFor={`${uid}-pill`} style={labelStyle}>圆角输入</label>
        <Input id={`${uid}-pill`} shape="pill" placeholder="输入搜索词" />
      </div>
    )
  }
  if (variant === 'invalid') {
    const invalid = email.length > 0 && !/.+@.+\..+/.test(email)
    const errorId = `${uid}-error`
    return (
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-email`} style={labelStyle}>
          联系邮箱
        </label>
        <Input
          id={`${uid}-email`}
          type="email"
          value={email}
          invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          onChange={e => setEmail(e.target.value)}
        />
        {invalid && (
          <p id={errorId} role="alert" style={errorStyle}>
            请输入有效邮箱
          </p>
        )}
      </div>
    )
  }
  if (variant === 'disabled') {
    return (
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-id`} style={labelStyle}>
          项目标识
        </label>
        <Input id={`${uid}-id`} value="wii-ui" disabled readOnly />
      </div>
    )
  }
  return (
    <div style={fieldStyle}>
      <label htmlFor={`${uid}-name`} style={labelStyle}>
        项目名称
      </label>
      <Input
        id={`${uid}-name`}
        value={name}
        maxLength={20}
        placeholder="输入项目名称"
        onChange={e => setName(e.target.value)}
        onEnter={() => setConfirmed(c => c + 1)}
      />
      <Status>
        已输入 {name.length}/20 个字符{confirmed > 0 ? `，已确认 ${confirmed} 次` : ''}
      </Status>
    </div>
  )
}

function inputCode(variant: string): string {
  if (variant === 'shape') {
    return `<div>\n  <Input shape="rounded" aria-label="面板输入" placeholder="输入名称" />\n  <Input shape="rounded" aria-label="带操作输入" type="password" showPasswordToggle />\n  <Input shape="pill" aria-label="圆角输入" placeholder="输入搜索词" />\n</div>`
  }
  if (variant === 'invalid') {
    return `function Example() {
  const [email, setEmail] = useState('wii@')
  const invalid = email.length > 0 && !/.+@.+\\..+/.test(email)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="contact-email">联系邮箱</label>
      <Input
        id="contact-email"
        type="email"
        value={email}
        invalid={invalid}
        onChange={e => setEmail(e.target.value)}
      />
      {invalid && <p role="alert">请输入有效邮箱</p>}
    </div>
  )
}`
  }
  if (variant === 'disabled') {
    return `function Example() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="project-id">项目标识</label>
      <Input id="project-id" value="wii-ui" disabled readOnly />
    </div>
  )
}`
  }
  return `function Example() {
  const [name, setName] = useState('')
  const [confirmed, setConfirmed] = useState(0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="project-name">项目名称</label>
      <Input
        id="project-name"
        value={name}
        maxLength={20}
        placeholder="输入项目名称"
        onChange={e => setName(e.target.value)}
        onEnter={() => setConfirmed(c => c + 1)}
      />
      <span>已输入 {name.length}/20 个字符{confirmed > 0 ? '，已确认 ' + confirmed + ' 次' : ''}</span>
    </div>
  )
}`
}

/* ---------- Textarea ---------- */

function TextareaDemo({ variant }: { variant: string }) {
  const uid = useId()
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(variant === 'invalid')
  const [draft, setDraft] = useState('')
  const [submitted, setSubmitted] = useState(0)

  if (variant === 'invalid') {
    const error = touched && reason.trim().length < 5 ? '至少填写 5 个字符' : undefined
    const errorId = `${uid}-error`
    return (
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-reason`} style={labelStyle}>
          驳回原因
        </label>
        <Textarea
          id={`${uid}-reason`}
          rows={3}
          value={reason}
          invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onBlur={() => setTouched(true)}
          onChange={e => setReason(e.target.value)}
        />
        {error && (
          <p id={errorId} role="alert" style={errorStyle}>
            {error}
          </p>
        )}
      </div>
    )
  }
  if (variant === 'shortcut') {
    return (
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-draft`} style={labelStyle}>
          处理意见
        </label>
        <Textarea
          id={`${uid}-draft`}
          rows={3}
          value={draft}
          placeholder="输入处理意见"
          onChange={e => setDraft(e.target.value)}
          onModEnter={() => setSubmitted(c => c + 1)}
        />
        <Status>按 ⌘/Ctrl + Enter 提交，已提交 {submitted} 次</Status>
      </div>
    )
  }
  return (
    <div style={fieldStyle}>
      <label htmlFor={`${uid}-note`} style={labelStyle}>
        发布说明
      </label>
      <Textarea
        id={`${uid}-note`}
        rows={4}
        maxLength={120}
        value={note}
        placeholder="说明本次变更"
        onChange={e => setNote(e.target.value)}
      />
      <Status>{note.length}/120</Status>
    </div>
  )
}

function textareaCode(variant: string): string {
  if (variant === 'invalid') {
    return `function Example() {
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(true)
  const error = touched && reason.trim().length < 5 ? '至少填写 5 个字符' : undefined
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>
      <label htmlFor="reject-reason">驳回原因</label>
      <Textarea
        id="reject-reason"
        rows={3}
        value={reason}
        invalid={Boolean(error)}
        onBlur={() => setTouched(true)}
        onChange={e => setReason(e.target.value)}
      />
      {error && <p role="alert">{error}</p>}
    </div>
  )
}`
  }
  if (variant === 'shortcut') {
    return `function Example() {
  const [draft, setDraft] = useState('')
  const [submitted, setSubmitted] = useState(0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>
      <label htmlFor="reply-draft">处理意见</label>
      <Textarea
        id="reply-draft"
        rows={3}
        value={draft}
        placeholder="输入处理意见"
        onChange={e => setDraft(e.target.value)}
        onModEnter={() => setSubmitted(c => c + 1)}
      />
      <span>按 ⌘/Ctrl + Enter 提交，已提交 {submitted} 次</span>
    </div>
  )
}`
  }
  return `function Example() {
  const [note, setNote] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 360 }}>
      <label htmlFor="release-note">发布说明</label>
      <Textarea
        id="release-note"
        rows={4}
        maxLength={120}
        value={note}
        placeholder="说明本次变更"
        onChange={e => setNote(e.target.value)}
      />
      <span>{note.length}/120</span>
    </div>
  )
}`
}

/* ---------- Checkbox ---------- */

const CHECKBOX_OPTIONS = [
  { id: 'spec', label: '设计规范' },
  { id: 'code', label: '组件代码' },
  { id: 'changelog', label: '变更记录' },
]

function CheckboxDemo({ variant }: { variant: string }) {
  const [notify, setNotify] = useState(false)
  const [selected, setSelected] = useState<string[]>(['spec', 'code'])

  if (variant === 'group') {
    const allChecked = selected.length === CHECKBOX_OPTIONS.length
    return (
      <div style={stackStyle}>
        <div role="group" aria-label="导出内容" style={{ ...stackStyle, gap: 4, maxWidth: 240 }}>
          <Checkbox
            label="全选"
            size="sm"
            checked={allChecked}
            indeterminate={selected.length > 0 && !allChecked}
            onChange={e =>
              setSelected(e.target.checked ? CHECKBOX_OPTIONS.map(option => option.id) : [])
            }
          />
          {CHECKBOX_OPTIONS.map(option => (
            <Checkbox
              key={option.id}
              size="sm"
              label={option.label}
              checked={selected.includes(option.id)}
              onChange={e =>
                setSelected(prev =>
                  e.target.checked
                    ? [...prev, option.id]
                    : prev.filter(id => id !== option.id),
                )
              }
            />
          ))}
        </div>
        <Status>已选 {selected.length} 项</Status>
      </div>
    )
  }
  if (variant === 'disabled') {
    return (
      <div style={rowStyle}>
        <Checkbox label="保留历史版本" size="sm" defaultChecked disabled />
        <Status>当前不可修改</Status>
      </div>
    )
  }
  return (
    <div style={rowStyle}>
      <Checkbox
        label="接收构建完成通知"
        checked={notify}
        onChange={e => setNotify(e.target.checked)}
      />
      <Status>{notify ? '通知已开启' : '通知已关闭'}</Status>
    </div>
  )
}

function checkboxCode(variant: string): string {
  if (variant === 'group') {
    return `function Example() {
  const options = [
    { id: 'spec', label: '设计规范' },
    { id: 'code', label: '组件代码' },
    { id: 'changelog', label: '变更记录' },
  ]
  const [selected, setSelected] = useState(['spec', 'code'])
  const allChecked = selected.length === options.length
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div role="group" aria-label="导出内容" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Checkbox
          label="全选"
          size="sm"
          checked={allChecked}
          indeterminate={selected.length > 0 && !allChecked}
          onChange={e => setSelected(e.target.checked ? options.map(o => o.id) : [])}
        />
        {options.map(option => (
          <Checkbox
            key={option.id}
            size="sm"
            label={option.label}
            checked={selected.includes(option.id)}
            onChange={e =>
              setSelected(prev =>
                e.target.checked ? [...prev, option.id] : prev.filter(id => id !== option.id),
              )
            }
          />
        ))}
      </div>
      <span>已选 {selected.length} 项</span>
    </div>
  )
}`
  }
  if (variant === 'disabled') {
    return `function Example() {
  return <Checkbox label="保留历史版本" size="sm" defaultChecked disabled />
}`
  }
  return `function Example() {
  const [notify, setNotify] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Checkbox
        label="接收构建完成通知"
        checked={notify}
        onChange={e => setNotify(e.target.checked)}
      />
      <span>{notify ? '通知已开启' : '通知已关闭'}</span>
    </div>
  )
}`
}

/* ---------- Radio ---------- */

const FORMAT_OPTIONS = [
  { value: 'pdf', label: 'PDF 文档' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'html', label: '静态 HTML' },
]

const PLAN_OPTIONS = [
  { value: 'monthly', label: '按月订阅' },
  { value: 'yearly', label: '按年订阅' },
]

function RadioDemo({ variant }: { variant: string }) {
  const [format, setFormat] = useState('pdf')
  const [plan, setPlan] = useState('monthly')

  if (variant === 'card') {
    const current = PLAN_OPTIONS.find(option => option.value === plan)?.label ?? ''
    return (
      <div style={stackStyle}>
        <Radio.Group
          aria-label="订阅周期"
          variant="card"
          orientation="horizontal"
          value={plan}
          onValueChange={setPlan}
        >
          {PLAN_OPTIONS.map(option => (
            <Radio.Item key={option.value} value={option.value} label={option.label} />
          ))}
        </Radio.Group>
        <Status>已选择：{current}</Status>
      </div>
    )
  }
  if (variant === 'disabled') {
    return (
      <div style={stackStyle}>
        <Radio.Group aria-label="数据区域" value="east" disabled>
          <Radio.Item value="east" label="华东" />
          <Radio.Item value="north" label="华北" />
        </Radio.Group>
        <Status>当前不可修改</Status>
      </div>
    )
  }
  const current = FORMAT_OPTIONS.find(option => option.value === format)?.label ?? ''
  return (
    <div style={stackStyle}>
      <Radio.Group aria-label="导出格式" value={format} onValueChange={setFormat}>
        {FORMAT_OPTIONS.map(option => (
          <Radio.Item key={option.value} value={option.value} label={option.label} />
        ))}
      </Radio.Group>
      <Status>当前格式：{current}</Status>
    </div>
  )
}

function radioCode(variant: string): string {
  if (variant === 'card') {
    return `function Example() {
  const [plan, setPlan] = useState('monthly')
  return (
    <Radio.Group
      aria-label="订阅周期"
      variant="card"
      orientation="horizontal"
      value={plan}
      onValueChange={setPlan}
    >
      <Radio.Item value="monthly" label="按月订阅" />
      <Radio.Item value="yearly" label="按年订阅" />
    </Radio.Group>
  )
}`
  }
  if (variant === 'disabled') {
    return `function Example() {
  return (
    <Radio.Group aria-label="数据区域" value="east" disabled>
      <Radio.Item value="east" label="华东" />
      <Radio.Item value="north" label="华北" />
    </Radio.Group>
  )
}`
  }
  return `function Example() {
  const [format, setFormat] = useState('pdf')
  return (
    <Radio.Group aria-label="导出格式" value={format} onValueChange={setFormat}>
      <Radio.Item value="pdf" label="PDF 文档" />
      <Radio.Item value="markdown" label="Markdown" />
      <Radio.Item value="html" label="静态 HTML" />
    </Radio.Group>
  )
}`
}

/* ---------- Switch ---------- */

function SwitchDemo({ variant }: { variant: string }) {
  const [checked, setChecked] = useState(variant === 'on')

  if (variant === 'disabled') {
    return (
      <div style={rowStyle}>
        <Switch label="自动同步" defaultChecked disabled />
        <Status>当前不可修改</Status>
      </div>
    )
  }
  return (
    <div style={rowStyle}>
      <Switch label="自动同步" checked={checked} onCheckedChange={setChecked} />
      <Status>{checked ? '已开启' : '已关闭'}</Status>
    </div>
  )
}

function switchCode(variant: string): string {
  if (variant === 'on') {
    return `function Example() {
  const [checked, setChecked] = useState(true)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Switch label="自动同步" checked={checked} onCheckedChange={setChecked} />
      <span>{checked ? '已开启' : '已关闭'}</span>
    </div>
  )
}`
  }
  if (variant === 'disabled') {
    return `function Example() {
  return <Switch label="自动同步" defaultChecked disabled />
}`
  }
  return `function Example() {
  const [checked, setChecked] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Switch label="自动同步" checked={checked} onCheckedChange={setChecked} />
      <span>{checked ? '已开启' : '已关闭'}</span>
    </div>
  )
}`
}

/* ---------- NativeSelect ---------- */

function NativeSelectDemo({ variant }: { variant: string }) {
  const uid = useId()
  const initial = variant === 'large' ? 'direct' : 'relay'
  const [current, setCurrent] = useState(initial)
  if (variant === 'multiple') {
    return (
      <div style={fieldStyle}>
        <label htmlFor={uid} style={labelStyle}>可用网络</label>
        <NativeSelect id={uid} multiple size={3} defaultValue={['relay', 'direct']}>
          <option value="relay">仅中继</option>
          <option value="direct">直连优先</option>
          <option value="auto">自动选择</option>
        </NativeSelect>
      </div>
    )
  }
  const invalid = variant === 'invalid'
  return (
    <form style={fieldStyle} onSubmit={event => event.preventDefault()} onReset={() => setCurrent(initial)}>
      <label htmlFor={uid} style={labelStyle}>网络模式</label>
      <NativeSelect id={uid} name="networkMode" defaultValue={invalid ? '' : initial}
        required invalid={invalid} disabled={variant === 'disabled'} size={variant === 'compact' ? 'sm' : variant === 'large' ? 'lg' : 'md'}
        aria-describedby={invalid ? uid + '-error' : undefined}
        onChange={event => setCurrent(event.currentTarget.value)}>
        <option value="" disabled>请选择</option>
        <optgroup label="连接方式">
          <option value="relay">仅中继</option>
          <option value="direct">{variant === 'large' ? '直连优先（跨网络时自动选择备用连接方式）' : '直连优先'}</option>
          <option value="auto" disabled>自动选择（暂不可用）</option>
        </optgroup>
      </NativeSelect>
      {invalid && <p id={uid + '-error'} style={errorStyle}>请选择连接方式</p>}
      {!invalid && variant !== 'disabled' && (
        <div style={rowStyle}>
          <Button type="reset" size="sm" variant="outline">重置</Button>
          <span style={statusStyle}>{current === 'direct' ? '直连优先' : '仅中继'}</span>
        </div>
      )}
    </form>
  )
}

function nativeSelectCode(variant: string) {
  if (variant === 'multiple') return `<label htmlFor="modes">可用网络</label>
<NativeSelect id="modes" multiple size={3} defaultValue={['relay', 'direct']}>
  <option value="relay">仅中继</option>
  <option value="direct">直连优先</option>
  <option value="auto">自动选择</option>
</NativeSelect>`
  const attrs = variant === 'invalid' ? 'required invalid defaultValue=""' : variant === 'disabled' ? 'disabled defaultValue="relay"' : variant === 'compact' ? 'size="sm" defaultValue="relay"' : variant === 'large' ? 'size="lg" defaultValue="direct"' : 'defaultValue="relay"'
  return `<label htmlFor="mode">网络模式</label>
<NativeSelect id="mode" name="networkMode" ${attrs}>
  <option value="" disabled>请选择</option>
  <option value="relay">仅中继</option>
  <option value="direct">${variant === 'large' ? '直连优先（跨网络时自动选择备用连接方式）' : '直连优先'}</option>
</NativeSelect>`
}

/* ---------- Select ---------- */

const ENV_OPTIONS: SelectOption[] = [
  { value: 'dev', label: '开发环境' },
  { value: 'staging', label: '预发环境' },
  { value: 'prod', label: '生产环境', disabled: true },
]

const OWNER_OPTIONS: SelectOption[] = [
  { value: 'zhang', label: '张伟' },
  { value: 'li', label: '李娜' },
  { value: 'wang', label: '王强' },
]

function SelectDemo({ variant }: { variant: string }) {
  const uid = useId()
  const [env, setEnv] = useState('')
  const [owner, setOwner] = useState('')

  if (variant === 'invalid') {
    const invalid = owner === ''
    const errorId = `${uid}-error`
    return (
      <div style={{ ...stackStyle, maxWidth: 320 }}>
        <label htmlFor={`${uid}-owner`} style={labelStyle}>
          负责人
        </label>
        <Select
          id={`${uid}-owner`}
          options={OWNER_OPTIONS}
          value={owner}
          onValueChange={setOwner}
          placeholder="请选择负责人"
          invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
        {invalid && (
          <p id={errorId} role="alert" style={errorStyle}>
            请选择负责人
          </p>
        )}
      </div>
    )
  }
  if (variant === 'disabled') {
    return (
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-env-disabled`} style={labelStyle}>
          部署环境
        </label>
        <Select id={`${uid}-env-disabled`} options={ENV_OPTIONS} value="staging" disabled />
      </div>
    )
  }
  const current = ENV_OPTIONS.find(option => option.value === env)?.label
  return (
    <div style={stackStyle}>
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-env`} style={labelStyle}>
          部署环境
        </label>
        <Select
          id={`${uid}-env`}
          options={ENV_OPTIONS}
          value={env}
          onValueChange={setEnv}
          placeholder="请选择环境"
        />
      </div>
      <Status>{current ? `当前环境：${current}` : '尚未选择环境'}</Status>
    </div>
  )
}

function selectCode(variant: string): string {
  if (variant === 'invalid') {
    return `function Example() {
  const options = [
    { value: 'zhang', label: '张伟' },
    { value: 'li', label: '李娜' },
    { value: 'wang', label: '王强' },
  ]
  const [owner, setOwner] = useState('')
  const invalid = owner === ''
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="owner">负责人</label>
      <Select
        id="owner"
        options={options}
        value={owner}
        onValueChange={setOwner}
        placeholder="请选择负责人"
        invalid={invalid}
      />
      {invalid && <p role="alert">请选择负责人</p>}
    </div>
  )
}`
  }
  if (variant === 'disabled') {
    return `function Example() {
  const options = [
    { value: 'dev', label: '开发环境' },
    { value: 'staging', label: '预发环境' },
    { value: 'prod', label: '生产环境', disabled: true },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="deploy-env">部署环境</label>
      <Select id="deploy-env" options={options} value="staging" disabled />
    </div>
  )
}`
  }
  return `function Example() {
  const options = [
    { value: 'dev', label: '开发环境' },
    { value: 'staging', label: '预发环境' },
    { value: 'prod', label: '生产环境', disabled: true },
  ]
  const [env, setEnv] = useState('')
  const current = options.find(option => option.value === env)?.label
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="deploy-env">部署环境</label>
      <Select
        id="deploy-env"
        options={options}
        value={env}
        onValueChange={setEnv}
        placeholder="请选择环境"
      />
      <span>{current ? '当前环境：' + current : '尚未选择环境'}</span>
    </div>
  )
}`
}

/* ---------- Slider ---------- */

function SliderDemo({ variant }: { variant: string }) {
  const [volume, setVolume] = useState(60)
  const [batch, setBatch] = useState(8)

  if (variant === 'disabled') {
    return <Slider label="并发数" value={4} min={1} max={16} disabled unit=" 个" />
  }
  if (variant === 'range') {
    return (
      <Slider
        label="批量大小"
        value={batch}
        onValueChange={setBatch}
        min={1}
        max={16}
        step={1}
        unit=" 项"
      />
    )
  }
  return (
    <Slider
      label="音量"
      value={volume}
      onValueChange={setVolume}
      min={0}
      max={100}
      step={1}
      unit="%"
    />
  )
}

function sliderCode(variant: string): string {
  if (variant === 'range') {
    return `function Example() {
  const [batch, setBatch] = useState(8)
  return (
    <Slider
      label="批量大小"
      value={batch}
      onValueChange={setBatch}
      min={1}
      max={16}
      step={1}
      unit=" 项"
    />
  )
}`
  }
  if (variant === 'disabled') {
    return `function Example() {
  return <Slider label="并发数" value={4} min={1} max={16} disabled unit=" 个" />
}`
  }
  return `function Example() {
  const [volume, setVolume] = useState(60)
  return (
    <Slider
      label="音量"
      value={volume}
      onValueChange={setVolume}
      min={0}
      max={100}
      step={1}
      unit="%"
    />
  )
}`
}

/* ---------- Combobox ---------- */

const CITY_OPTIONS: ComboboxOption[] = [
  { value: 'shanghai', label: '上海', keywords: ['shanghai', 'sh'] },
  { value: 'beijing', label: '北京', keywords: ['beijing', 'bj'] },
  { value: 'shenzhen', label: '深圳', keywords: ['shenzhen', 'sz'] },
  { value: 'hangzhou', label: '杭州', keywords: ['hangzhou', 'hz'] },
  { value: 'chengdu', label: '成都', keywords: ['chengdu', 'cd'] },
]

const MEMBER_OPTIONS: ComboboxOption[] = [
  { value: 'chen', label: '陈默' },
  { value: 'lin', label: '林然' },
  { value: 'zhou', label: '周屿', disabled: true },
]

function ComboboxDemo({ variant }: { variant: string }) {
  const uid = useId()
  const [city, setCity] = useState('')
  const [member, setMember] = useState('')

  if (variant === 'invalid') {
    const invalid = member === ''
    const errorId = `${uid}-error`
    return (
      <div style={{ ...stackStyle, maxWidth: 320 }}>
        <label htmlFor={`${uid}-member`} style={labelStyle}>
          评审人
        </label>
        <Combobox
          id={`${uid}-member`}
          options={MEMBER_OPTIONS}
          value={member}
          onValueChange={setMember}
          placeholder="搜索评审人"
          invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        />
        {invalid && (
          <p id={errorId} role="alert" style={errorStyle}>
            请选择评审人
          </p>
        )}
      </div>
    )
  }
  const current = CITY_OPTIONS.find(option => option.value === city)?.label
  return (
    <div style={stackStyle}>
      <div style={fieldStyle}>
        <label htmlFor={`${uid}-city`} style={labelStyle}>
          所在城市
        </label>
        <Combobox
          id={`${uid}-city`}
          options={CITY_OPTIONS}
          value={city}
          onValueChange={setCity}
          placeholder="输入城市或拼音"
        />
      </div>
      <Status>{current ? `已选择：${current}` : '未选择城市'}</Status>
    </div>
  )
}

function comboboxCode(variant: string): string {
  if (variant === 'invalid') {
    return `function Example() {
  const options = [
    { value: 'chen', label: '陈默' },
    { value: 'lin', label: '林然' },
    { value: 'zhou', label: '周屿', disabled: true },
  ]
  const [member, setMember] = useState('')
  const invalid = member === ''
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="reviewer">评审人</label>
      <Combobox
        id="reviewer"
        options={options}
        value={member}
        onValueChange={setMember}
        placeholder="搜索评审人"
        invalid={invalid}
      />
      {invalid && <p role="alert">请选择评审人</p>}
    </div>
  )
}`
  }
  return `function Example() {
  const options = [
    { value: 'shanghai', label: '上海', keywords: ['shanghai', 'sh'] },
    { value: 'beijing', label: '北京', keywords: ['beijing', 'bj'] },
    { value: 'shenzhen', label: '深圳', keywords: ['shenzhen', 'sz'] },
    { value: 'hangzhou', label: '杭州', keywords: ['hangzhou', 'hz'] },
    { value: 'chengdu', label: '成都', keywords: ['chengdu', 'cd'] },
  ]
  const [city, setCity] = useState('')
  const current = options.find(option => option.value === city)?.label
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 320 }}>
      <label htmlFor="city">所在城市</label>
      <Combobox
        id="city"
        options={options}
        value={city}
        onValueChange={setCity}
        placeholder="输入城市或拼音"
      />
      <span>{current ? '已选择：' + current : '未选择城市'}</span>
    </div>
  )
}`
}

/* ---------- DatePicker ---------- */

function DatePickerDemo({ variant }: { variant: string }) {
  const [start, setStart] = useState('2026-12-31')
  const [deadline, setDeadline] = useState('')
  const [dt, setDt] = useState('2026-12-31T10:30')
  const [monthVal, setMonthVal] = useState('2026-12')
  const [yearVal, setYearVal] = useState('2026')

  if (variant === 'datetime') {
    return (
      <div style={stackStyle}>
        <DatePicker
          label="定时发布时间"
          picker="datetime"
          value={dt}
          onValueChange={setDt}
        />
        <Status>{dt ? `已选：${dt}` : '未选择日期时间'}</Status>
      </div>
    )
  }
  if (variant === 'month') {
    return (
      <div style={{ ...stackStyle, gap: 14 }}>
        <DatePicker label="账单月份" picker="month" value={monthVal} onValueChange={setMonthVal} />
        <DatePicker label="归档年份" picker="year" value={yearVal} onValueChange={setYearVal} />
        <Status>月份：{monthVal || '未选'} · 年份：{yearVal || '未选'}</Status>
      </div>
    )
  }
  if (variant === 'range') {
    return (
      <div style={stackStyle}>
        <DatePicker
          label="工作日截止日期"
          value={deadline}
          min="2026-01-01"
          max="2027-12-31"
          disabledDates={date => date.getDay() === 0 || date.getDay() === 6}
          onValueChange={setDeadline}
        />
        <Status>{deadline ? `截止日期：${deadline}` : '仅限工作日可选（周末已禁用）'}</Status>
      </div>
    )
  }
  if (variant === 'disabled') {
    return <DatePicker label="归档日期" defaultValue="2026-01-15" disabled />
  }
  return (
    <div style={stackStyle}>
      <DatePicker
        label="开始日期"
        value={start}
        presets={[
          { label: '今天', value: '2026-12-31' },
          { label: '元旦', value: '2027-01-01' },
          { label: '一周后', value: '2027-01-07' },
        ]}
        onValueChange={setStart}
      />
      <Status>{start ? `开始日期：${start}` : '未设置开始日期'}</Status>
    </div>
  )
}

function datePickerCode(variant: string): string {
  if (variant === 'datetime') {
    return `<DatePicker label="定时发布时间" picker="datetime" value={dt} onValueChange={setDt} />`
  }
  if (variant === 'month') {
    return `<DatePicker label="账单月份" picker="month" value={month} onValueChange={setMonth} />
<DatePicker label="归档年份" picker="year" value={year} onValueChange={setYear} />`
  }
  if (variant === 'range') {
    return `<DatePicker
  label="工作日截止日期"
  min="2026-01-01"
  max="2027-12-31"
  disabledDates={date => date.getDay() === 0 || date.getDay() === 6}
  value={deadline}
  onValueChange={setDeadline}
/>`
  }
  if (variant === 'disabled') {
    return `<DatePicker label="归档日期" defaultValue="2026-01-15" disabled />`
  }
  return `<DatePicker
  label="开始日期"
  value={start}
  presets={[
    { label: '今天', value: '2026-12-31' },
    { label: '元旦', value: '2027-01-01' },
    { label: '一周后', value: '2027-01-07' },
  ]}
  onValueChange={setStart}
/>`
}

/* ---------- TimePicker ---------- */

function TimePickerDemo({ variant }: { variant: string }) {
  const [remind, setRemind] = useState('09:30')
  const [precise, setPrecise] = useState('14:25:30')
  const [ampm, setAmpm] = useState('15:00')
  const [meeting, setMeeting] = useState('10:30')

  if (variant === 'seconds') {
    return (
      <div style={stackStyle}>
        <TimePicker
          label="精确触发时间"
          showSeconds
          minuteStep={1}
          secondStep={5}
          value={precise}
          onValueChange={setPrecise}
        />
        <Status>{precise ? `触发时间：${precise}` : '未设置'}</Status>
      </div>
    )
  }
  if (variant === 'ampm') {
    return (
      <div style={stackStyle}>
        <TimePicker
          label="12 小时制会议"
          use12Hours
          minuteStep={15}
          value={ampm}
          onValueChange={setAmpm}
        />
        <Status>{ampm ? `24h 值：${ampm}` : '未设置'}</Status>
      </div>
    )
  }
  if (variant === 'range') {
    return (
      <div style={stackStyle}>
        <TimePicker
          label="工作时段预约"
          value={meeting}
          minTime="09:00"
          maxTime="18:00"
          minuteStep={15}
          onValueChange={setMeeting}
        />
        <Status>{meeting ? `预约时间：${meeting}（限 09:00–18:00）` : '未设置预约时间'}</Status>
      </div>
    )
  }
  if (variant === 'disabled') {
    return <TimePicker label="结束时间" defaultValue="18:00" disabled />
  }
  return (
    <div style={stackStyle}>
      <TimePicker
        label="提醒时间"
        value={remind}
        presets={[
          { label: '上班 09:00', value: '09:00' },
          { label: '午后 14:00', value: '14:00' },
          { label: '日终 18:00', value: '18:00' },
        ]}
        onValueChange={setRemind}
      />
      <Status>{remind ? `提醒时间：${remind}` : '未设置提醒时间'}</Status>
    </div>
  )
}

function timePickerCode(variant: string): string {
  if (variant === 'seconds') {
    return `<TimePicker label="精确触发时间" showSeconds minuteStep={1} secondStep={5} value={val} onValueChange={setVal} />`
  }
  if (variant === 'ampm') {
    return `<TimePicker label="12 小时制会议" use12Hours minuteStep={15} value={val} onValueChange={setVal} />`
  }
  if (variant === 'range') {
    return `<TimePicker label="工作时段预约" minTime="09:00" maxTime="18:00" minuteStep={15} value={val} onValueChange={setVal} />`
  }
  if (variant === 'disabled') {
    return `<TimePicker label="结束时间" defaultValue="18:00" disabled />`
  }
  return `<TimePicker
  label="提醒时间"
  value={remind}
  presets={[
    { label: '上班 09:00', value: '09:00' },
    { label: '午后 14:00', value: '14:00' },
    { label: '日终 18:00', value: '18:00' },
  ]}
  onValueChange={setRemind}
/>`
}

/* ---------- ColorPicker ---------- */

const ACCENT_SWATCHES = ['#0f766e', '#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#e11d48', '#18181b']

function ColorPickerDemo({ variant }: { variant: string }) {
  const [primary, setPrimary] = useState('#0f766e')
  const [popoverColor, setPopoverColor] = useState('#1d4ed8cc')
  const [accent, setAccent] = useState('#10b981')

  if (variant === 'popover') {
    return (
      <div style={stackStyle}>
        <span style={labelStyle}>弹层取色（含透明度）</span>
        <ColorPicker
          aria-label="弹层主题色"
          triggerMode="popover"
          showAlpha
          value={popoverColor}
          onValueChange={setPopoverColor}
        />
        <Status>当前色值：{popoverColor}</Status>
      </div>
    )
  }
  if (variant === 'custom') {
    return (
      <div style={stackStyle}>
        <span style={labelStyle}>品牌色板与透明度</span>
        <ColorPicker
          aria-label="强调色"
          showAlpha
          value={accent}
          onValueChange={setAccent}
          swatches={ACCENT_SWATCHES}
        />
        <Status>当前色值：{accent}</Status>
      </div>
    )
  }
  return (
    <div style={stackStyle}>
      <span style={labelStyle}>2D 色谱与格式切换</span>
      <ColorPicker aria-label="主题色" value={primary} onValueChange={setPrimary} />
      <Status>当前色值：{primary}</Status>
    </div>
  )
}

function colorPickerCode(variant: string): string {
  if (variant === 'popover') {
    return `<ColorPicker
  aria-label="弹层主题色"
  triggerMode="popover"
  showAlpha
  value={color}
  onValueChange={setColor}
/>`
  }
  if (variant === 'custom') {
    return `<ColorPicker
  aria-label="强调色"
  showAlpha
  value={accent}
  onValueChange={setAccent}
  swatches={['#0f766e', '#10b981', '#0ea5e9', '#6366f1', '#f59e0b', '#e11d48', '#18181b']}
/>`
  }
  return `<ColorPicker aria-label="主题色" value={color} onValueChange={setColor} />`
}

/* ---------- TreeSelect ---------- */

const WORKSPACE_NODES: TreeNode[] = [
  {
    id: 'design',
    label: '设计系统',
    children: [
      { id: 'tokens', label: '令牌' },
      {
        id: 'components',
        label: '组件',
        children: [
          { id: 'button', label: 'Button' },
          { id: 'select', label: 'Select' },
        ],
      },
    ],
  },
  {
    id: 'docs',
    label: '文档',
    children: [
      { id: 'guide', label: '接入指南' },
      { id: 'changelog', label: '更新记录' },
    ],
  },
]

function findNodeLabel(nodes: TreeNode[], id: string): string | undefined {
  for (const node of nodes) {
    if (node.id === id) return node.label
    if (node.children) {
      const found = findNodeLabel(node.children, id)
      if (found) return found
    }
  }
  return undefined
}

function TreeSelectDemo({ variant }: { variant: string }) {
  const [target, setTarget] = useState(variant === 'selected' ? 'components' : '')
  const label = findNodeLabel(WORKSPACE_NODES, target)
  return (
    <div style={stackStyle}>
      <span style={labelStyle}>目标目录</span>
      <TreeSelect
        nodes={WORKSPACE_NODES}
        value={target}
        onValueChange={setTarget}
        placeholder="请选择目录"
        aria-label="目标目录"
      />
      <Status>{label ? `已选择：${label}` : '未选择目录'}</Status>
    </div>
  )
}

function treeSelectCode(variant: string): string {
  const selectedValue = variant === 'selected' ? 'components' : ''
  return `function Example() {
  const nodes = [
    {
      id: 'design',
      label: '设计系统',
      children: [
        { id: 'tokens', label: '令牌' },
        {
          id: 'components',
          label: '组件',
          children: [
            { id: 'button', label: 'Button' },
            { id: 'select', label: 'Select' },
          ],
        },
      ],
    },
    {
      id: 'docs',
      label: '文档',
      children: [
        { id: 'guide', label: '接入指南' },
        { id: 'changelog', label: '更新记录' },
      ],
    },
  ]
  const [target, setTarget] = useState('${selectedValue}')
  return (
    <TreeSelect
      nodes={nodes}
      value={target}
      onValueChange={setTarget}
      placeholder="请选择目录"
      aria-label="目标目录"
    />
  )
}`
}

/* ---------- Form ---------- */

function FormDemo({ variant }: { variant: string }) {
  const [name, setName] = useState('')
  const [slug, setSlug] = useState(variant === 'invalid' ? 'Wii UI' : '')
  const [attempted, setAttempted] = useState(variant === 'invalid')
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState('')

  const nameError = name.trim() === '' ? '请输入项目名称' : undefined
  const slugError =
    slug === ''
      ? '请输入项目标识'
      : /^[a-z0-9-]+$/.test(slug)
        ? undefined
        : '仅支持小写字母、数字和连字符'

  const handleSubmit = () => {
    setAttempted(true)
    if (nameError || slugError) {
      setCreated('')
      return
    }
    setSubmitting(true)
    void wait(700).then(() => {
      setSubmitting(false)
      setCreated(name.trim())
    })
  }

  return (
    <Form.Root onSubmit={handleSubmit} submitting={submitting} style={{ ...stackStyle, gap: 16 }}>
      <Form.Field label="项目名称" required error={attempted ? nameError : undefined}>
        {control => (
          <Input
            {...control}
            value={name}
            placeholder="例如：文档中心"
            onChange={e => setName(e.target.value)}
          />
        )}
      </Form.Field>
      <Form.Field
        label="项目标识"
        required
        error={attempted ? slugError : undefined}
        hint="用于访问路径，创建后不可修改"
      >
        {control => (
          <Input
            {...control}
            value={slug}
            placeholder="例如：docs-center"
            onChange={e => setSlug(e.target.value)}
          />
        )}
      </Form.Field>
      <div style={rowStyle}>
        <Form.Submit loading={submitting}>创建项目</Form.Submit>
        {created && <Status>已创建项目：{created}</Status>}
      </div>
    </Form.Root>
  )
}

function formCode(variant: string): string {
  if (variant === 'invalid') {
    return `function Example() {
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('Wii UI')
  const [attempted, setAttempted] = useState(true)
  const nameError = name.trim() === '' ? '请输入项目名称' : undefined
  const slugError =
    slug === ''
      ? '请输入项目标识'
      : /^[a-z0-9-]+$/.test(slug)
        ? undefined
        : '仅支持小写字母、数字和连字符'
  return (
    <Form.Root onSubmit={() => setAttempted(true)}>
      <Form.Field label="项目名称" required error={attempted ? nameError : undefined}>
        {control => <Input {...control} value={name} onChange={e => setName(e.target.value)} />}
      </Form.Field>
      <Form.Field label="项目标识" required error={attempted ? slugError : undefined}>
        {control => <Input {...control} value={slug} onChange={e => setSlug(e.target.value)} />}
      </Form.Field>
      <Form.Submit>创建项目</Form.Submit>
    </Form.Root>
  )
}`
  }
  return `function Example() {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const handleSubmit = async () => {
    if (name.trim() === '') return
    setSubmitting(true)
    await new Promise(resolve => setTimeout(resolve, 700))
    setSubmitting(false)
  }
  return (
    <Form.Root onSubmit={() => void handleSubmit()} submitting={submitting}>
      <Form.Field label="项目名称" required error={name.trim() === '' ? '请输入项目名称' : undefined}>
        {control => <Input {...control} value={name} onChange={e => setName(e.target.value)} />}
      </Form.Field>
      <Form.Field label="项目标识" required hint="用于访问路径，创建后不可修改">
        {control => <Input {...control} placeholder="例如：docs-center" />}
      </Form.Field>
      <Form.Submit loading={submitting}>创建项目</Form.Submit>
    </Form.Root>
  )
}`
}

/* ---------- FileUpload ---------- */

function FileUploadDemo({ variant }: { variant: string }) {
  if (variant === 'single') {
    return (
      <FileUpload
        label="选择配置文件"
        accept=".json"
        multiple={false}
        onUpload={async file => {
          await wait(500)
          if (!file.name.toLowerCase().endsWith('.json')) {
            return { status: 'skipped', message: '仅支持 JSON' }
          }
          if (file.size > 512 * 1024) {
            return { status: 'failed', message: '超过 512 KB' }
          }
          return { status: 'success' }
        }}
      />
    )
  }
  return (
    <FileUpload
      label="批量上传图片或 PDF"
      accept=".png,.jpg,.jpeg,.pdf"
      multiple
      onUpload={async file => {
        await wait(600)
        const ext = file.name.toLowerCase().split('.').pop() ?? ''
        if (!['png', 'jpg', 'jpeg', 'pdf'].includes(ext)) {
          return { status: 'skipped', message: '不支持的格式' }
        }
        if (file.size > 2 * 1024 * 1024) {
          return { status: 'failed', message: '超过 2 MB' }
        }
        return { status: 'success' }
      }}
    />
  )
}

function fileUploadCode(variant: string): string {
  if (variant === 'batch') {
    return `function Example() {
  return (
    <FileUpload
      label="批量上传图片或 PDF"
      accept=".png,.jpg,.jpeg,.pdf"
      multiple
      onUpload={async file => {
        await new Promise(resolve => setTimeout(resolve, 600))
        const ext = file.name.toLowerCase().split('.').pop() ?? ''
        if (!['png', 'jpg', 'jpeg', 'pdf'].includes(ext)) {
          return { status: 'skipped', message: '不支持的格式' }
        }
        if (file.size > 2 * 1024 * 1024) {
          return { status: 'failed', message: '超过 2 MB' }
        }
        return { status: 'success' }
      }}
    />
  )
}`
  }
  return `function Example() {
  return (
    <FileUpload
      label="选择配置文件"
      accept=".json"
      multiple={false}
      onUpload={async file => {
        await new Promise(resolve => setTimeout(resolve, 500))
        if (!file.name.toLowerCase().endsWith('.json')) {
          return { status: 'skipped', message: '仅支持 JSON' }
        }
        if (file.size > 512 * 1024) {
          return { status: 'failed', message: '超过 512 KB' }
        }
        return { status: 'success' }
      }}
    />
  )
}`
}

/* ---------- FilterBar ---------- */

const INITIAL_CHIPS: FilterChip[] = [
  { id: 'status', label: '状态', value: '进行中' },
  { id: 'owner', label: '负责人', value: '林然' },
]

function FilterBarDemo({ variant }: { variant: string }) {
  const [query, setQuery] = useState('')
  const [chips, setChips] = useState<FilterChip[]>(INITIAL_CHIPS)
  const [saved, setSaved] = useState<string | null>(null)

  if (variant === 'search') {
    return (
      <div style={{ ...stackStyle, maxWidth: 520 }}>
        <FilterBar
          query={query}
          onQueryChange={setQuery}
          placeholder="搜索任务"
          actions={
            <Button
              size="sm"
              variant="outline"
              disabled={query === ''}
              onClick={() => setQuery('')}
            >
              清空
            </Button>
          }
        />
        <Status>{query ? `正在搜索：${query}` : '输入关键词开始搜索'}</Status>
      </div>
    )
  }
  return (
    <div style={{ ...stackStyle, maxWidth: 520 }}>
      <FilterBar
        query={query}
        onQueryChange={value => {
          setQuery(value)
          setSaved(null)
        }}
        placeholder="添加筛选条件"
        chips={chips}
        onRemoveChip={id => {
          setChips(prev => prev.filter(chip => chip.id !== id))
          setSaved(null)
        }}
        onClearAll={() => {
          setChips([])
          setQuery('')
          setSaved(null)
        }}
        actions={
          <Button size="sm" variant="outline" onClick={() => setSaved(query)}>
            保存筛选
          </Button>
        }
      />
      <Status>
        {saved === null ? '尚未保存筛选' : `已保存筛选：${saved || '全部条件'}`}
      </Status>
    </div>
  )
}

function filterBarCode(variant: string): string {
  if (variant === 'search') {
    return `function Example() {
  const [query, setQuery] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 520 }}>
      <FilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="搜索任务"
        actions={
          <Button size="sm" variant="outline" disabled={query === ''} onClick={() => setQuery('')}>
            清空
          </Button>
        }
      />
      <span>{query ? '正在搜索：' + query : '输入关键词开始搜索'}</span>
    </div>
  )
}`
  }
  return `function Example() {
  const [query, setQuery] = useState('')
  const [chips, setChips] = useState([
    { id: 'status', label: '状态', value: '进行中' },
    { id: 'owner', label: '负责人', value: '林然' },
  ])
  const [saved, setSaved] = useState<string | null>(null)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 520 }}>
      <FilterBar
        query={query}
        onQueryChange={value => {
          setQuery(value)
          setSaved(null)
        }}
        placeholder="添加筛选条件"
        chips={chips}
        onRemoveChip={id => {
          setChips(prev => prev.filter(chip => chip.id !== id))
          setSaved(null)
        }}
        onClearAll={() => {
          setChips([])
          setQuery('')
          setSaved(null)
        }}
        actions={
          <Button size="sm" variant="outline" onClick={() => setSaved(query)}>
            保存筛选
          </Button>
        }
      />
      <span>{saved === null ? '尚未保存筛选' : '已保存筛选：' + (saved || '全部条件')}</span>
    </div>
  )
}`
}

/* ---------- ButtonGroup ---------- */

const ALIGN_OPTIONS = [
  { value: 'left', label: '左对齐' },
  { value: 'center', label: '居中' },
  { value: 'right', label: '右对齐' },
]

const PUBLISH_MODES = [
  { value: 'manual', label: '手动发布' },
  { value: 'schedule', label: '定时发布' },
  { value: 'continuous', label: '持续部署' },
]

function ButtonGroupDemo({ variant }: { variant: string }) {
  const [align, setAlign] = useState('left')
  const [mode, setMode] = useState('schedule')

  if (variant === 'vertical') {
    const current = PUBLISH_MODES.find(item => item.value === mode)?.label ?? ''
    return (
      <div style={stackStyle}>
        <ButtonGroup orientation="vertical" aria-label="发布方式">
          {PUBLISH_MODES.map(item => (
            <Button
              key={item.value}
              size="sm"
              variant={mode === item.value ? 'primary' : 'outline'}
              aria-pressed={mode === item.value}
              onClick={() => setMode(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </ButtonGroup>
        <Status>发布方式：{current}</Status>
      </div>
    )
  }
  const current = ALIGN_OPTIONS.find(item => item.value === align)?.label ?? ''
  return (
    <div style={stackStyle}>
      <ButtonGroup aria-label="文本对齐">
        {ALIGN_OPTIONS.map(item => (
          <Button
            key={item.value}
            size="sm"
            variant={align === item.value ? 'primary' : 'outline'}
            aria-pressed={align === item.value}
            onClick={() => setAlign(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </ButtonGroup>
      <Status>对齐方式：{current}</Status>
    </div>
  )
}

function buttonGroupCode(variant: string): string {
  if (variant === 'vertical') {
    return `function Example() {
  const [mode, setMode] = useState('schedule')
  const modes = [
    { value: 'manual', label: '手动发布' },
    { value: 'schedule', label: '定时发布' },
    { value: 'continuous', label: '持续部署' },
  ]
  return (
    <ButtonGroup orientation="vertical" aria-label="发布方式">
      {modes.map(item => (
        <Button
          key={item.value}
          size="sm"
          variant={mode === item.value ? 'primary' : 'outline'}
          aria-pressed={mode === item.value}
          onClick={() => setMode(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </ButtonGroup>
  )
}`
  }
  return `function Example() {
  const [align, setAlign] = useState('left')
  const options = [
    { value: 'left', label: '左对齐' },
    { value: 'center', label: '居中' },
    { value: 'right', label: '右对齐' },
  ]
  return (
    <ButtonGroup aria-label="文本对齐">
      {options.map(item => (
        <Button
          key={item.value}
          size="sm"
          variant={align === item.value ? 'primary' : 'outline'}
          aria-pressed={align === item.value}
          onClick={() => setAlign(item.value)}
        >
          {item.label}
        </Button>
      ))}
    </ButtonGroup>
  )
}`
}

/* ---------- SplitButton ---------- */

function SplitButtonDemo({ variant }: { variant: string }) {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  if (variant === 'outline') {
    return (
      <div style={stackStyle}>
        <SplitButton
          label="发布版本"
          variant="outline"
          size="sm"
          onPrimaryClick={() => setMessage('已发布到预发环境')}
          items={[
            { id: 'build', label: '仅构建，不发布', onSelect: () => setMessage('已完成构建') },
            {
              id: 'prod',
              label: '发布到生产环境',
              danger: true,
              onSelect: () => setMessage('已发布到生产环境'),
            },
          ]}
        />
        <Status>{message || '选择发布操作'}</Status>
      </div>
    )
  }
  if (variant === 'async') {
    return (
      <div style={stackStyle}>
        <SplitButton
          label="保存并发布"
          loading={saving}
          onPrimaryClick={() => {
            setSaving(true)
            setMessage('')
            void wait(900).then(() => {
              setSaving(false)
              setMessage('已保存并发布')
            })
          }}
          items={[
            { id: 'save-draft', label: '仅保存草稿', onSelect: () => setMessage('已保存草稿') },
            {
              id: 'discard',
              label: '放弃更改',
              danger: true,
              onSelect: () => setMessage('已放弃更改'),
            },
          ]}
        />
        <Status>{saving ? '发布中…' : message || '待发布'}</Status>
      </div>
    )
  }
  return (
    <div style={stackStyle}>
      <SplitButton
        label="保存设置"
        onPrimaryClick={() => setMessage('已保存设置')}
        items={[
          { id: 'export', label: '导出配置 JSON', onSelect: () => setMessage('已导出配置 JSON') },
          { id: 'reset', label: '恢复默认值', danger: true, onSelect: () => setMessage('已恢复默认值') },
        ]}
      />
      <Status>{message || '选择保存操作'}</Status>
    </div>
  )
}

function splitButtonCode(variant: string): string {
  if (variant === 'outline') {
    return `function Example() {
  const [message, setMessage] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SplitButton
        label="发布版本"
        variant="outline"
        size="sm"
        onPrimaryClick={() => setMessage('已发布到预发环境')}
        items={[
          { id: 'build', label: '仅构建，不发布', onSelect: () => setMessage('已完成构建') },
          {
            id: 'prod',
            label: '发布到生产环境',
            danger: true,
            onSelect: () => setMessage('已发布到生产环境'),
          },
        ]}
      />
      <span>{message || '选择发布操作'}</span>
    </div>
  )
}`
  }
  if (variant === 'async') {
    return `function Example() {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const handlePublish = async () => {
    setSaving(true)
    setMessage('')
    await new Promise(resolve => setTimeout(resolve, 900))
    setSaving(false)
    setMessage('已保存并发布')
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SplitButton
        label="保存并发布"
        loading={saving}
        onPrimaryClick={() => void handlePublish()}
        items={[
          { id: 'save-draft', label: '仅保存草稿', onSelect: () => setMessage('已保存草稿') },
          {
            id: 'discard',
            label: '放弃更改',
            danger: true,
            onSelect: () => setMessage('已放弃更改'),
          },
        ]}
      />
      <span>{saving ? '发布中…' : message || '待发布'}</span>
    </div>
  )
}`
  }
  return `function Example() {
  const [message, setMessage] = useState('')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <SplitButton
        label="保存设置"
        onPrimaryClick={() => setMessage('已保存设置')}
        items={[
          { id: 'export', label: '导出配置 JSON', onSelect: () => setMessage('已导出配置 JSON') },
          { id: 'reset', label: '恢复默认值', danger: true, onSelect: () => setMessage('已恢复默认值') },
        ]}
      />
      <span>{message || '选择保存操作'}</span>
    </div>
  )
}`
}

/* ---------- Link ---------- */

function LinkDemo({ variant }: { variant: string }) {
  const targetId = `${useId()}-target`
  const [clicks, setClicks] = useState(0)

  if (variant === 'external') {
    return (
      <div style={rowStyle}>
        <Link href="https://react.dev/learn" external underline="always">
          React 学习指南
        </Link>
      </div>
    )
  }
  return (
    <div style={rowStyle}>
      <Link
        href={`#${targetId}`}
        underline={variant === 'always' ? 'always' : 'hover'}
        onClick={() => setClicks(c => c + 1)}
      >
        查看版本信息
      </Link>
      <Status id={targetId}>当前版本 0.0.0（点击 {clicks} 次）</Status>
    </div>
  )
}

function linkCode(variant: string): string {
  if (variant === 'external') {
    return `function Example() {
  return (
    <Link href="https://react.dev/learn" external underline="always">
      React 学习指南
    </Link>
  )
}`
  }
  if (variant === 'always') {
    return `function Example() {
  const [clicks, setClicks] = useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Link href="#version-info" underline="always" onClick={() => setClicks(c => c + 1)}>
        查看版本信息
      </Link>
      <span id="version-info">当前版本 0.0.0（点击 {clicks} 次）</span>
    </div>
  )
}`
  }
  return `function Example() {
  const [clicks, setClicks] = useState(0)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Link href="#version-info" onClick={() => setClicks(c => c + 1)}>
        查看版本信息
      </Link>
      <span id="version-info">当前版本 0.0.0（点击 {clicks} 次）</span>
    </div>
  )
}`
}

export const uiControlsDemos: DemoRegistry = {
  Button: {
    summary: '触发提交、保存或删除等操作，支持加载与禁用状态。',
    variants: [
      { id: 'primary', label: '主要操作' },
      { id: 'outline', label: '次要操作' },
      { id: 'danger', label: '危险操作' },
      { id: 'loading', label: '加载状态' },
    ],
    compact: true,
    render: variant => <ButtonDemo key={variant} variant={variant} />,
    code: variant => buttonCode(variant),
  },
  IconButton: {
    summary: '用图标表达单一操作，必须提供 aria-label。',
    variants: [
      { id: 'ghost', label: '收藏切换' },
      { id: 'outline', label: '刷新' },
      { id: 'danger', label: '删除' },
    ],
    compact: true,
    render: variant => <IconButtonDemo key={variant} variant={variant} />,
    code: variant => iconButtonCode(variant),
  },
  Input: {
    summary: '收集单行文本，支持尺寸、错误与禁用状态。',
    variants: [
      { id: 'default', label: '基础输入' },
      { id: 'invalid', label: '校验错误' },
      { id: 'disabled', label: '禁用' },
      { id: 'shape', label: '控件形状' },
    ],
    render: variant => <InputDemo key={variant} variant={variant} />,
    code: variant => inputCode(variant),
  },
  Textarea: {
    summary: '收集多行文本，支持错误态与快捷键提交。',
    variants: [
      { id: 'default', label: '基础输入' },
      { id: 'invalid', label: '校验错误' },
      { id: 'shortcut', label: '快捷键提交' },
    ],
    render: variant => <TextareaDemo key={variant} variant={variant} />,
    code: variant => textareaCode(variant),
  },
  Checkbox: {
    summary: '在一组独立选项中进行多选或勾选单项。',
    variants: [
      { id: 'single', label: '单项勾选' },
      { id: 'group', label: '多选组' },
      { id: 'disabled', label: '禁用' },
    ],
    render: variant => <CheckboxDemo key={variant} variant={variant} />,
    code: variant => checkboxCode(variant),
  },
  Radio: {
    summary: '在互斥选项中选择一项，支持卡片式分组。',
    variants: [
      { id: 'default', label: '默认单选' },
      { id: 'card', label: '卡片单选' },
      { id: 'disabled', label: '禁用' },
    ],
    render: variant => <RadioDemo key={variant} variant={variant} />,
    code: variant => radioCode(variant),
  },
  Switch: {
    summary: '即时切换单个布尔设置，立即生效。',
    variants: [
      { id: 'off', label: '默认关闭' },
      { id: 'on', label: '默认开启' },
      { id: 'disabled', label: '禁用' },
    ],
    compact: true,
    render: variant => <SwitchDemo key={variant} variant={variant} />,
    code: variant => switchCode(variant),
  },
  NativeSelect: {
    summary: '原生表单选择、系统键盘和多选语义，使用统一输入框样式。',
    variants: [
      { id: 'default', label: '默认' },
      { id: 'compact', label: '紧凑' },
      { id: 'large', label: '宽松长文本' },
      { id: 'invalid', label: '校验错误' },
      { id: 'disabled', label: '禁用' },
      { id: 'multiple', label: '原生多选' },
    ],
    render: variant => <NativeSelectDemo key={variant} variant={variant} />,
    code: variant => nativeSelectCode(variant),
  },
  Select: {
    summary: '从固定选项中选择一项，支持错误与禁用状态。',
    variants: [
      { id: 'default', label: '默认' },
      { id: 'invalid', label: '校验错误' },
      { id: 'disabled', label: '禁用' },
    ],
    render: variant => <SelectDemo key={variant} variant={variant} />,
    code: variant => selectCode(variant),
  },
  Slider: {
    summary: '在连续区间内调整数值。',
    variants: [
      { id: 'default', label: '百分比' },
      { id: 'range', label: '数值区间' },
      { id: 'disabled', label: '禁用' },
    ],
    render: variant => <SliderDemo key={variant} variant={variant} />,
    code: variant => sliderCode(variant),
  },
  Combobox: {
    summary: '在可搜索的选项列表中筛选并选择一项。',
    variants: [
      { id: 'default', label: '搜索选择' },
      { id: 'invalid', label: '校验错误' },
    ],
    render: variant => <ComboboxDemo key={variant} variant={variant} />,
    code: variant => comboboxCode(variant),
  },
  DatePicker: {
    summary: '自绘弹出日历：支持日期、月份、年份、日期时间、快捷预设、范围与禁用日期。',
    variants: [
      { id: 'default', label: '日期与预设' },
      { id: 'datetime', label: '日期时间' },
      { id: 'month', label: '月份与年份' },
      { id: 'range', label: '禁用周末' },
      { id: 'disabled', label: '禁用' },
    ],
    render: variant => <DatePickerDemo key={variant} variant={variant} />,
    code: variant => datePickerCode(variant),
  },
  TimePicker: {
    summary: '自绘多列时间面板：支持时分秒、12 小时制 AM/PM、步长、时间范围与快捷预设。',
    variants: [
      { id: 'default', label: '时分与预设' },
      { id: 'seconds', label: '含秒选择' },
      { id: 'ampm', label: '12 小时制' },
      { id: 'range', label: '工作时段' },
      { id: 'disabled', label: '禁用' },
    ],
    render: variant => <TimePickerDemo key={variant} variant={variant} />,
    code: variant => timePickerCode(variant),
  },
  ColorPicker: {
    summary: '2D HSV 色谱、色相/透明度滑块、HEX/RGB/HSL 格式切换、弹层模式与预设色板。',
    variants: [
      { id: 'default', label: '2D 色谱面板' },
      { id: 'popover', label: '弹层与透明度' },
      { id: 'custom', label: '自定义色板' },
    ],
    render: variant => <ColorPickerDemo key={variant} variant={variant} />,
    code: variant => colorPickerCode(variant),
  },
  TreeSelect: {
    summary: '从带层级的目录树中搜索并选择节点。',
    variants: [
      { id: 'empty', label: '未选择' },
      { id: 'selected', label: '预选节点' },
    ],
    render: variant => <TreeSelectDemo key={variant} variant={variant} />,
    code: variant => treeSelectCode(variant),
  },
  Form: {
    summary: '组织带标签、提示与校验的表单字段并统一提交。',
    variants: [
      { id: 'default', label: '基础表单' },
      { id: 'invalid', label: '校验错误' },
    ],
    render: variant => <FormDemo key={variant} variant={variant} />,
    code: variant => formCode(variant),
  },
  FileUpload: {
    summary: '选择本地文件并展示逐项上传结果与失败重试。',
    variants: [
      { id: 'single', label: '单文件' },
      { id: 'batch', label: '批量上传' },
    ],
    render: variant => <FileUploadDemo key={variant} variant={variant} />,
    code: variant => fileUploadCode(variant),
  },
  FilterBar: {
    summary: '展示搜索框与已启用筛选条件，支持移除与清空。',
    variants: [
      { id: 'chips', label: '筛选条件' },
      { id: 'search', label: '仅搜索' },
    ],
    render: variant => <FilterBarDemo key={variant} variant={variant} />,
    code: variant => filterBarCode(variant),
  },
  ButtonGroup: {
    summary: '将多个相关操作按钮组合排列。',
    variants: [
      { id: 'horizontal', label: '水平分组' },
      { id: 'vertical', label: '垂直分组' },
    ],
    compact: true,
    render: variant => <ButtonGroupDemo key={variant} variant={variant} />,
    code: variant => buttonGroupCode(variant),
  },
  SplitButton: {
    summary: '合并主操作与可选次要操作的下拉菜单。',
    variants: [
      { id: 'primary', label: '主要操作' },
      { id: 'outline', label: '次要操作' },
      { id: 'async', label: '异步提交' },
    ],
    compact: true,
    render: variant => <SplitButtonDemo key={variant} variant={variant} />,
    code: variant => splitButtonCode(variant),
  },
  Link: {
    summary: '用于页面内或外部跳转的文本链接。',
    variants: [
      { id: 'hover', label: '悬停下划线' },
      { id: 'always', label: '始终下划线' },
      { id: 'external', label: '外部链接' },
    ],
    compact: true,
    render: variant => <LinkDemo key={variant} variant={variant} />,
    code: variant => linkCode(variant),
  },
}

export default uiControlsDemos
