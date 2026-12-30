import { expect, test } from '@playwright/test'

test.describe('P4.4 AI Synthetic Replay', () => {
  test('replays out-of-order events safely, blocks private/sensitive leaks, approves action, and ignores late chunks after stop', async ({
    page,
  }) => {
    await page.goto('/?view=lab')

    const section = page.getByRole('region', { name: 'P4 AI 交互回放' })
    await section.getByRole('button', { name: '回放合成事件' }).click()

    const transcript = section.getByRole('log')
    await expect(transcript).toContainText('已完成安全检查，并生成回滚方案。')
    await expect(transcript).not.toContainText('SECRET_REASONING')
    await expect(transcript).not.toContainText('CROSS_SESSION_LEAK')
    await expect(transcript).not.toContainText('sk-live-secret')
    await expect(transcript).toContainText('audit_config')
    await expect(transcript).toContainText('分发与回退规范')

    // Host-authorized approval
    await section.getByRole('button', { name: '批准执行' }).click()
    await expect(section.getByText('已批准')).toBeVisible()

    // Stop and inject late chunk -> late chunk must NOT append
    await section.getByRole('button', { name: '停止并注入迟到片段' }).click()
    await expect(transcript).toContainText('（已停止）')
    await expect(transcript).not.toContainText('LATE_AFTER_STOP')
  })
})
