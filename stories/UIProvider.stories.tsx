import type { Meta, StoryObj } from '@storybook/react-vite'
import { UIPortal, UIProvider } from '@weimin96/wiui'

const meta = {
  title: 'Foundation/UIProvider',
  component: UIProvider,
  args: {
    theme: 'light',
    density: 'default',
    motion: 'system',
    children: null,
  },
} satisfies Meta<typeof UIProvider>

export default meta
type Story = StoryObj<typeof meta>

function SurfaceCard({ title, detail }: { title: string; detail: string }) {
  return (
    <div
      style={{
        background: 'var(--wii-surface)',
        color: 'var(--wii-text)',
        border: '1px solid var(--wii-border)',
        borderRadius: 'var(--wii-radius)',
        padding: 'var(--wii-gap)',
        display: 'grid',
        gap: '8px',
      }}
    >
      <strong>{title}</strong>
      <span style={{ color: 'var(--wii-muted)' }}>{detail}</span>
    </div>
  )
}

export const SideBySideThemes: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
      <UIProvider theme="light" density="default">
        <SurfaceCard title="浅色区域" detail="theme=light · density=default" />
      </UIProvider>
      <UIProvider theme="dark" density="compact">
        <SurfaceCard title="深色紧凑区域" detail="theme=dark · density=compact" />
      </UIProvider>
    </div>
  ),
}

export const DensityAndReducedMotion: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '12px' }}>
      <UIProvider theme="light" density="compact" motion="reduced">
        <SurfaceCard title="紧凑 + 减少动效" detail="control=1.75rem · duration=0ms" />
      </UIProvider>
      <UIProvider theme="light" density="comfortable" motion="system">
        <SurfaceCard title="宽松 + 跟随系统动效" detail="control=2.5rem · duration=180ms" />
      </UIProvider>
    </div>
  ),
}

export const PortalInheritance: Story = {
  render: () => (
    <UIProvider theme="dark" density="compact" motion="reduced">
      <SurfaceCard title="宿主区域" detail="下方 Portal 内容挂载在 document.body 并继承深色紧凑变量" />
      {typeof document !== 'undefined' && (
        <UIPortal target={document.body}>
          <div
            style={{
              position: 'fixed',
              right: '16px',
              bottom: '16px',
              background: 'var(--wii-surface)',
              color: 'var(--wii-text)',
              border: '1px solid var(--wii-border)',
              borderRadius: 'var(--wii-radius)',
              padding: 'var(--wii-gap)',
            }}
          >
            Portal 继承区域
          </div>
        </UIPortal>
      )}
    </UIProvider>
  ),
}
