import { act, render } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  createMultiStepFlow,
  DockLayout,
  migrateFormDraft,
  type DockLayoutHandle,
} from '@weimin96/wiui'

describe('Stage 49 — DockLayout popout windows, Form multi-step flow & versioned draft migration', () => {
  it('pops out a DockLayout panel into a separate browser window and reclaims it on close', () => {
    const popDoc = document.implementation.createHTMLDocument('Popout')
    const listeners: Record<string, Array<() => void>> = {}
    let isClosed = false
    const fakeWin = {
      document: popDoc,
      get closed() {
        return isClosed
      },
      addEventListener: (ev: string, fn: () => void) => {
        listeners[ev] = [...(listeners[ev] ?? []), fn]
      },
      close: vi.fn(() => {
        isClosed = true
      }),
    } as unknown as Window

    const openSpy = vi.spyOn(window, 'open').mockReturnValue(fakeWin)
    const ref = createRef<DockLayoutHandle>()

    const { container } = render(
      <DockLayout
        ref={ref}
        panels={[
          { id: 'main', title: 'Main', content: <div>Main Content</div> },
          { id: 'inspector', title: 'Inspector', content: <div data-testid="insp-body">Inspector Body</div> },
        ]}
      />,
    )

    let popped = false
    act(() => {
      popped = ref.current!.popoutPanel('inspector')
    })
    expect(popped).toBe(true)
    expect(openSpy).toHaveBeenCalledTimes(1)
    expect(popDoc.body.textContent).toContain('Inspector Body')
    // Removed from main dock tabs while popped out
    expect(container.querySelector('[role="tab"][data-panel-id="inspector"]')).toBeNull()

    // Simulate closing the popout window -> automatically reclaims back into main dock tree
    act(() => {
      for (const fn of listeners.beforeunload ?? []) fn()
    })
    expect(container.querySelector('[role="tab"][data-panel-id="inspector"]')).toBeTruthy()
    openSpy.mockRestore()
  })

  it('drives a multi-step form flow with dynamic conditional steps and per-step validation', async () => {
    type StepId = 'account' | 'enterprise' | 'review'
    type FormData = { email: string; isEnterprise: boolean; seats: number }

    const flow = createMultiStepFlow<StepId, FormData>({
      steps: [
        { id: 'account', title: 'Account' },
        { id: 'enterprise', title: 'Enterprise', when: v => v.isEnterprise },
        { id: 'review', title: 'Review' },
      ],
      validateStep: (step, v): Record<string, string> | boolean => {
        if (step === 'account' && !v.email.includes('@')) return { email: 'Invalid email' }
        if (step === 'enterprise' && v.seats < 5) return { seats: 'Min 5 seats' }
        return true
      },
    })

    // Blocked by validation
    const bad = await flow.next({ email: 'nope', isEnterprise: false, seats: 1 })
    expect(bad.ok).toBe(false)
    expect(bad.errors).toEqual({ email: 'Invalid email' })

    // Non-enterprise skips 'enterprise' step directly to 'review'
    const ok = await flow.next({ email: 'a@b.com', isEnterprise: false, seats: 1 })
    expect(ok.ok).toBe(true)
    expect(flow.getState({ email: 'a@b.com', isEnterprise: false, seats: 1 }).currentStep).toBe('review')
    expect(flow.back({ email: 'a@b.com', isEnterprise: false, seats: 1 })).toBe(true)
    expect(flow.getState({ email: 'a@b.com', isEnterprise: false, seats: 1 }).currentStep).toBe('account')
  })

  it('migrates versioned form drafts sequentially and falls back safely on corrupt drafts', () => {
    const legacyDraft = { schemaVersion: 1, data: { fullName: 'Ada Lovelace' } }
    const result = migrateFormDraft<{ firstName: string; lastName: string; role: string }>(legacyDraft, {
      targetVersion: 3,
      migrations: {
        1: d => {
          const [firstName = '', lastName = ''] = String((d as { fullName: string }).fullName).split(' ')
          return { firstName, lastName }
        },
        2: d => ({ ...(d as Record<string, unknown>), role: 'member' }),
      },
      fallback: { firstName: '', lastName: '', role: 'guest' },
    })

    expect(result.ok).toBe(true)
    expect(result.migrated).toBe(true)
    expect(result.fromVersion).toBe(1)
    expect(result.toVersion).toBe(3)
    expect(result.data).toEqual({ firstName: 'Ada', lastName: 'Lovelace', role: 'member' })

    const corrupt = migrateFormDraft('not-an-object', {
      targetVersion: 3,
      migrations: {},
      fallback: { firstName: '', lastName: '', role: 'guest' },
    })
    expect(corrupt.ok).toBe(false)
    expect(corrupt.data.role).toBe('guest')
  })
})
