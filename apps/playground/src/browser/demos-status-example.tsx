import { StatusIndicator } from '@weimin96/wiui'
import type { CSSProperties } from 'react'

function Signal() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="19" r="1" data-wii-motion-segment="" />
    <path d="M8 15a6 6 0 0 1 8 0" data-wii-motion-segment="" style={{ '--wii-motion-segment-index': 1 } as CSSProperties} />
    <path d="M4 11a12 12 0 0 1 16 0" data-wii-motion-segment="" style={{ '--wii-motion-segment-index': 2 } as CSSProperties} />
  </svg>
}

function FailedIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" />
  </svg>
}

export function StatusExamples() {
  return <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
    <StatusIndicator tone="success" label="可连接" icon={<Signal />} motion="stagger" />
    <StatusIndicator loading label="连接中" size="md" />
    <StatusIndicator tone="warning" label="待确认" />
    <StatusIndicator tone="danger" icon={<FailedIcon />} label="传输失败" description="目标文件已存在" iconOnly />
  </div>
}
