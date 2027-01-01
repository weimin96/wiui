import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@weimin96/wiui/styles.css'
import './style.css'
import { BrowserApp } from './browser/BrowserApp.js'

const LabsApp = lazy(() => import('./Labs.js').then(module => ({ default: module.LabsApp })))

function Root() {
  const params = new URLSearchParams(window.location.search)
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const isLab =
    params.get('view') === 'lab' ||
    window.location.pathname.replace(/\/$/, '') === `${base}/lab`
  return isLab ? (
    <Suspense fallback={<div className="app-loading">正在加载工程验证区…</div>}>
      <LabsApp />
    </Suspense>
  ) : (
    <BrowserApp />
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
