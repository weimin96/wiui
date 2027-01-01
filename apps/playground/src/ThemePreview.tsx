import { useId, useRef, useState } from 'react'
import {
  Braces,
  Download,
  Monitor,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react'
import { Badge, Button, Checkbox, IconButton, Input, Link, Switch, UIPortal, UIProvider, useToast } from '@weimin96/wiui'
import tokens from '../../../packages/tokens/theme.css?url'

export const themes = [
  ['light', '浅色', Sun],
  ['dark', '深色', Moon],
  ['system', '系统', Monitor],
] as const
export const densities = [
  ['compact', '紧凑'],
  ['default', '标准'],
  ['comfortable', '宽松'],
] as const
export const presets = [
  ['clean', 'Clean'],
  ['studio', 'Studio'],
  ['expressive', 'Expressive'],
  ['touch', 'Touch'],
] as const
const files = [
  ['主题变量表', 'theme.css', tokens, Braces],
] as const
const shades = ['primary', 'success', 'warning', 'danger', 'muted', 'border'] as const

// The same contours use the preview's own color-scheme, including system mode.
function Landscape() {
  const id = useId()
  return (
    <svg className="landscape" viewBox="0 0 540 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="light-dark(#abe0dd,#192651)" />
          <stop offset=".82" stopColor="light-dark(#fff3cd,#9983cc)" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="M0 0h540v128H0z" />
      <circle cx="354" cy="57" r="37" fill="light-dark(#fff9dc,#fff)" opacity=".15" />
      <circle cx="354" cy="57" r="25" fill="light-dark(#fffce5,#fbf1ff)" />
      <path
        fill="light-dark(#87beba,#756db0)"
        d="M0 72 70 57 93 60 184 35 215 49 272 62 306 57 385 78 479 42 540 55V128H0Z"
      />
      <path
        fill="light-dark(#549d97,#494886)"
        d="M0 71 84 80 145 75 170 78 250 52 299 73 339 80 380 79 444 60 540 32V128H0Z"
      />
      <path
        fill="light-dark(#297e78,#30326a)"
        d="M0 43 59 61 93 65 177 92 237 98 320 88 366 91 440 78 540 55V128H0Z"
      />
      <path fill="light-dark(#abded5,#948bc4)" d="M180 100H440L310 128H148L247 115Z" />
      <path
        fill="light-dark(#145d56,#1e2351)"
        d="M0 77 62 89 127 88 195 102 269 110 190 117 256 128H0ZM540 76 451 90 393 94 308 108 379 110 286 128H540Z"
      />
      <path
        fill="light-dark(#0d4943,#131836)"
        d="M0 89Q54 96 91 111T210 128H0ZM540 86Q476 121 337 128H540Z"
      />
      <path d="M321 105h34m-54 6h32m-81 9h58" stroke="white" opacity=".5" strokeLinecap="round" />
      <path
        d="M222 29q5-2 9 2 2-5 7-6m6 13q4-2 7 1 2-4 6-5"
        fill="none"
        stroke="light-dark(#275b5a,#eeeaff)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ThemePreview({ name, initial }: { name: string; initial: 'light' | 'dark' }) {
  const [theme, setTheme] = useState<(typeof themes)[number][0]>(initial)
  const [density, setDensity] = useState<(typeof densities)[number][0]>('default')
  const [preset, setPreset] = useState<(typeof presets)[number][0]>('clean')
  const [query, setQuery] = useState('')
  const [checked, setChecked] = useState(true)
  const [enabled, setEnabled] = useState(true)
  const dialog = useRef<HTMLDialogElement>(null)
  const matches = files.filter(([title]) => title.includes(query.trim()))
  const toast = useToast()

  const copyToken = async (key: string) => {
    const token = `var(--wii-${key})`
    try {
      await navigator.clipboard.writeText(token)
      toast.show({ title: `已复制 ${token}`, variant: 'success' })
    } catch {
      toast.show({ title: '剪贴板不可用', description: token, variant: 'danger' })
    }
  }

  return (
    <UIProvider theme={theme} density={density} preset={preset}>
      <section aria-label={name} className="preview">
        <Landscape />
        <div className="preview-body">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2>{name}</h2>
            <div className="segments" role="group" aria-label="主题">
              {themes.map(([key, label, Icon]) => (
                <IconButton
                  key={key}
                  size="sm"
                  variant="ghost"
                  aria-label={label}
                  aria-pressed={theme === key}
                  onClick={() => setTheme(key)}
                >
                  <Icon size={16} />
                </IconButton>
              ))}
            </div>
          </div>
          <div className="segments density" role="group" aria-label="信息密度">
            {densities.map(([key, label]) => (
              <Button
                key={key}
                size="sm"
                variant="ghost"
                aria-pressed={density === key}
                onClick={() => setDensity(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          <div className="segments density" role="group" aria-label="视觉预设">
            {presets.map(([key, label]) => (
              <Button
                key={key}
                size="sm"
                variant="ghost"
                aria-pressed={preset === key}
                onClick={() => setPreset(key)}
              >
                {label}
              </Button>
            ))}
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="file-search">
              <Search size={16} aria-hidden="true" />
              <Input
                type="search"
                aria-label="筛选文件"
                placeholder="筛选文件"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <Button variant="primary" onClick={() => dialog.current?.showModal()}>
              <SlidersHorizontal size={15} />
              查看参数
            </Button>
          </div>
          <ul aria-live="polite">
            {matches.map(([title, filename, url, Icon]) => (
              <li key={filename}>
                <Link href={url} download={filename} className="file-link" aria-label={`下载${title}`}>
                  <Icon size={17} />
                  <span>{title}</span>
                  <Download size={15} />
                </Link>
              </li>
            ))}
            {!matches.length && (
              <li className="flex items-center justify-between gap-2 flex-wrap">
                没有匹配项
                <Button size="xs" variant="outline" onClick={() => setQuery('')}>
                  清除筛选
                </Button>
              </li>
            )}
          </ul>
          <div className="palette" aria-label="语义色">
            {shades.map((key) => (
              <Button
                key={key}
                variant="ghost"
                size="xs"
                title={`复制 --wii-${key}`}
                aria-label={`复制 --wii-${key}`}
                onClick={() => void copyToken(key)}
              >
                <span style={{ backgroundColor: 'var(--wii-' + key + ')' }} />
              </Button>
            ))}
          </div>
          <div
            aria-label="控件视觉校准矩阵"
            style={{
              display: 'grid',
              gap: 8,
              padding: 10,
              borderRadius: 'var(--wii-radius-container, 10px)',
              border: '1px solid var(--wii-border)',
              background: 'var(--wii-layer-surface, var(--wii-surface))',
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--wii-muted)' }}>
              控件视觉校准矩阵 · {preset} / {density}
            </div>
            <div className="flex items-center flex-wrap gap-2">
              <Button size="sm" variant="primary">主操作</Button>
              <Button size="sm" variant="secondary">次操作</Button>
              <Button size="sm" variant="outline">描边</Button>
              <Button size="sm" variant="ghost">轻量</Button>
              <Button size="sm" variant="primary" disabled>禁用</Button>
            </div>
            <div className="flex items-center flex-wrap gap-3">
              <Input size="sm" defaultValue="12,480.00" aria-label="校准数值输入" style={{ width: 132 }} />
              <Checkbox checked={checked} onChange={e => setChecked(e.target.checked)} label="已选" />
              <Switch checked={enabled} onCheckedChange={setEnabled} label="启用" />
              <Badge tone="success" dot>正常</Badge>
              <Badge tone="warning">告警</Badge>
              <Badge tone="danger">异常</Badge>
            </div>
          </div>
        </div>
        <UIPortal target={document.body}>
          <dialog ref={dialog} className="preview-params" aria-label={name + '参数'}>
            <div className="flex items-center justify-between gap-4">
              <h2>{name}参数</h2>
              <IconButton aria-label="关闭" onClick={() => dialog.current?.close()}>
                <X />
              </IconButton>
            </div>
            <p>主题　{themes.find((t) => t[0] === theme)?.[1]}</p>
            <p>密度　{densities.find((d) => d[0] === density)?.[1]}</p>
          </dialog>
        </UIPortal>
      </section>
    </UIProvider>
  )
}
