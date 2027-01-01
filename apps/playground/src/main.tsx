import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@weimin96/wiui/styles.css'
import './style.css'
import { BrowserApp } from './browser/BrowserApp.js'

const LabsApp = lazy(() => import('./Labs.js').then(module => ({ default: module.LabsApp })))
const DocsHub = lazy(() => import('./DocsHub.js').then(module => ({ default: module.DocsHub })))

function Root() {
  const params = new URLSearchParams(window.location.search)
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const path = window.location.pathname.replace(/\/$/, '')
  const view = params.get('view')
  const isLab = view === 'lab' || path === `${base}/lab`
  const isDocs = view === 'docs' || path === `${base}/docs`
  if (isLab) {
    return (
      <Suspense fallback={<div className="app-loading">正在加载工程验证区…</div>}>
        <LabsApp />
      </Suspense>
    )
  }
  if (isDocs) {
    return (
      <Suspense fallback={<div className="app-loading">正在加载文档中心…</div>}>
        <DocsHub />
      </Suspense>
    )
  }
  return <BrowserApp />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
