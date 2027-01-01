import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { UIProvider } from '@weimin96/wiui'
import { FileManager } from '../registry/blocks/FileManager.js'
import { ChatWorkspace } from '../registry/blocks/ChatWorkspace.js'
import { SettingsPage } from '../registry/blocks/SettingsPage.js'
import { Dashboard } from '../registry/blocks/Dashboard.js'

describe('Self-hosted Registry Blocks (P5.2)', () => {
  it('renders FileManager, ChatWorkspace, SettingsPage, and Dashboard strictly from @weimin96/wiui', () => {
    render(
      <UIProvider>
        <FileManager
          tree={[{ id: 'kb', label: '文档库', kind: 'folder' }]}
          rows={[{ id: '1', name: 'README.md', status: '已同步' }]}
        />
        <ChatWorkspace messages={[]} onSend={vi.fn()} />
        <SettingsPage initialWorkspaceName="Wii 生产区" />
        <Dashboard
          metrics={[{ id: 'm1', label: '活跃数据源', value: '12' }]}
          tasks={[{ id: 't1', title: '索引刷新', status: '完成' }]}
        />
      </UIProvider>,
    )

    expect(screen.getByText('文档库')).toBeInTheDocument()
    expect(screen.getByText('README.md')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Wii 生产区')).toBeInTheDocument()
    expect(screen.getByText('活跃数据源')).toBeInTheDocument()
    expect(screen.getByText('索引刷新')).toBeInTheDocument()
  })
})
