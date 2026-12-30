import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App as DemoApp } from '../demo/src/App.js'

describe('Demo consumer app (demo/)', () => {
  it('navigates across KB, Canvas, AI, and Settings views and creates a knowledge base', async () => {
    const user = userEvent.setup()
    render(<DemoApp />)

    // Default KB view
    expect(screen.getByRole('heading', { name: '企业知识库管理' })).toBeInTheDocument()

    // Open Create Dialog, type name, submit
    await user.click(screen.getByRole('button', { name: /新建知识库/ }))
    await user.type(screen.getByRole('textbox', { name: '知识库名称' }), 'Demo 测试知识库')
    await user.click(screen.getByRole('button', { name: '创建' }))
    expect(screen.getByText('Demo 测试知识库')).toBeInTheDocument()

    // Switch to Canvas view
    await user.click(screen.getByRole('button', { name: /空间工作台/ }))
    expect(screen.getByRole('heading', { name: /空间工作台/ })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '属性浮窗' })).toBeInTheDocument()

    // Switch to AI view & approve action
    await user.click(screen.getByRole('button', { name: /AI 助手与审批/ }))
    expect(screen.getByRole('heading', { name: 'AI 助手与高风险审批' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '批准执行' }))
    expect(screen.getByTestId('demo-status-bar')).toHaveTextContent('已批准：批量重建知识库索引')

    // Switch to Settings view
    await user.click(screen.getByRole('button', { name: /系统设置/ }))
    expect(screen.getByRole('heading', { name: '系统设置' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存设置' })).toBeInTheDocument()
  })
})
