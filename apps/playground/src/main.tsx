import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Layers, Moon, Sun, Monitor, FileText, SlidersHorizontal, X } from 'lucide-react'
import { UIProvider, UIPortal } from '@wii/ui'
import '@wii/ui/styles.css'
import './style.css'

const themes = [
  ['light', '浅色', Sun], ['dark', '深色', Moon], ['system', '系统', Monitor],
] as const
const densities = [['compact', '紧凑'], ['default', '标准'], ['comfortable', '宽松']] as const
const files = ['组件设计规范', '交互验收清单', '主题变量表']
const shades = ['primary', 'success', 'warning', 'danger', 'muted', 'border'] as const

function Sample({ name, initial }: { name: string; initial: 'light' | 'dark' }) {
  const [theme, setTheme] = useState<typeof themes[number][0]>(initial)
  const [density, setDensity] = useState<typeof densities[number][0]>('default')
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const matches = files.filter(file => file.includes(query.trim()))

  return <UIProvider theme={theme} density={density}>
    <section aria-label={name} className="sample">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2>{name}</h2>
        <div className="flex gap-1" role="group" aria-label="主题">
          {themes.map(([key, label, Icon]) =>
            <button key={key} aria-label={label} aria-pressed={theme === key}
              onClick={() => setTheme(key)}><Icon size={16} /></button>)}
        </div>
      </div>
      <div className="density flex" role="group" aria-label="信息密度">
        {densities.map(([key, label]) =>
          <button key={key} aria-pressed={density === key}
            onClick={() => setDensity(key)}>{label}</button>)}
      </div>
      <div className="sheet">
        <div className="flex gap-2 flex-wrap">
          <input type="search" aria-label="筛选文件" placeholder="筛选文件" value={query}
            onChange={event => setQuery(event.target.value)} />
          <button className="primary" onClick={() => dialog.current?.showModal()}>
            <SlidersHorizontal />查看参数
          </button>
        </div>
        <ul aria-live="polite">
          {matches.map(file => <li key={file}><FileText />{file}</li>)}
          {!matches.length && <li>没有匹配项<button onClick={() => setQuery('')}>清除筛选</button></li>}
        </ul>
      </div>
      <div className="flex gap-2" aria-label="语义色">
        {shades.map(key => <div key={key} className="swatch" title={key}
          style={{ backgroundColor: 'var(--wii-' + key + ')' }} />)}
      </div>
      <UIPortal target={document.body}>
        <dialog ref={dialog} aria-label={name + '参数'}>
          <div className="flex items-center justify-between gap-4">
            <h2>{name}参数</h2>
            <button aria-label="关闭" onClick={() => dialog.current?.close()}><X /></button>
          </div>
          <p>主题　{themes.find(t => t[0] === theme)?.[1]}</p>
          <p>密度　{densities.find(d => d[0] === density)?.[1]}</p>
          <code>--wii-primary</code>
        </dialog>
      </UIPortal>
    </section>
  </UIProvider>
}

function App() {
  const [reduced, setReduced] = useState(false)
  return <UIProvider theme="light" motion={reduced ? 'reduced' : 'system'}>
    <header><div className="wrap flex items-center justify-between gap-4">
      <strong className="flex items-center gap-2"><Layers color="#1d4ed8" /> Wii UI</strong>
      <label className="flex items-center gap-2"><input type="checkbox" checked={reduced}
        onChange={event => setReduced(event.target.checked)} />减少动效</label>
    </div></header>
    <main className="wrap">
      <h1>主题与密度</h1>
      <div className="grid gap-5 md:grid-cols-2">
        <Sample name="预览 A" initial="light" />
        <Sample name="预览 B" initial="dark" />
      </div>
    </main>
  </UIProvider>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
