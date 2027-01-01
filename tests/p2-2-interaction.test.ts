import { describe, expect, it } from 'vitest'
import {
  buildContainerSnapCandidates,
  cancelDragSession,
  clampRectToBounds,
  commitDragSession,
  computeResizeRect,
  computeSnap,
  startDragSession,
  type SnapCandidate,
  type SnapLockState,
} from '@weimin96/wiui-interaction'

describe('@weimin96/wiui-interaction pure geometry', () => {
  const bounds = { width: 1000, height: 800 }

  it('matches exact snap/lock/release trajectory 18->16->9->8->12->19->20 on right edge', () => {
    const rightDistances = [18, 16, 9, 8, 12, 19, 20]
    const expectedStatuses = ['free', 'preview', 'preview', 'locked', 'locked', 'locked', 'free']
    const candidates = buildContainerSnapCandidates(bounds)

    let lock: SnapLockState = { x: null, y: null }
    const observed: string[] = []

    for (const dist of rightDistances) {
      const width = 200
      const raw = { x: bounds.width - width - dist, y: 100, width, height: 150 }
      const result = computeSnap(raw, { bounds, candidates, lockState: lock })
      observed.push(result.status.x)
      lock = result.lock
      if (result.status.x === 'locked') {
        expect(result.rect.x + result.rect.width).toBe(bounds.width)
      }
    }

    expect(observed).toEqual(expectedStatuses)
  })

  it('locks both axes independently at bottom-right corner (right=7, bottom=6)', () => {
    const raw = { x: 1000 - 200 - 7, y: 800 - 150 - 6, width: 200, height: 150 }
    const result = computeSnap(raw, { bounds })

    expect(result.status).toEqual({ x: 'locked', y: 'locked' })
    expect(result.rect.x).toBe(800)
    expect(result.rect.y).toBe(650)
    expect(result.guides).toHaveLength(2)
  })

  it('suspends snap and clears lock & guides when Alt is held', () => {
    const locked = computeSnap(
      { x: 1000 - 200 - 5, y: 100, width: 200, height: 150 },
      { bounds },
    )
    expect(locked.status.x).toBe('locked')

    const raw = { x: 1000 - 200 - 5, y: 100, width: 200, height: 150 }
    const withAlt = computeSnap(raw, { bounds, lockState: locked.lock, altKey: true })
    expect(withAlt.status).toEqual({ x: 'free', y: 'free' })
    expect(withAlt.lock).toEqual({ x: null, y: null })
    expect(withAlt.guides).toHaveLength(0)
    expect(withAlt.rect).toEqual(raw)
  })

  it('resolves tie priority: container > element > center > grid > lexical id', () => {
    const raw = { x: 496, y: 100, width: 200, height: 100 }
    const candidates: SnapCandidate[] = [
      { id: 'grid:500', kind: 'grid', axis: 'x', position: 500, anchor: 'start' },
      { id: 'center:500', kind: 'center', axis: 'x', position: 500, anchor: 'start' },
      {
        id: 'elem:500',
        kind: 'element',
        axis: 'x',
        position: 500,
        anchor: 'start',
        rect: { x: 500, y: 120, width: 100, height: 100 },
      },
      { id: 'container:500', kind: 'container', axis: 'x', position: 500, anchor: 'start' },
    ]
    const res = computeSnap(raw, { bounds, candidates })
    expect(res.lock.x?.id).toBe('container:500')

    // Element without orthogonal overlap is excluded
    const nonOverlapping: SnapCandidate[] = [
      {
        id: 'elem:far',
        kind: 'element',
        axis: 'x',
        position: 500,
        anchor: 'start',
        rect: { x: 500, y: 500, width: 100, height: 100 },
      },
      { id: 'grid:500', kind: 'grid', axis: 'x', position: 500, anchor: 'start' },
    ]
    const res2 = computeSnap(raw, { bounds, candidates: nonOverlapping })
    expect(res2.lock.x?.id).toBe('grid:500')
  })

  it('keeps right edge fixed when resizing west past minWidth', () => {
    const origin = { x: 300, y: 100, width: 200, height: 150 }
    const resized = computeResizeRect(
      origin,
      'w',
      { dx: 150, dy: 0 },
      bounds,
      { minWidth: 160, minHeight: 100 },
    )

    expect(resized.width).toBe(160)
    expect(resized.x + resized.width).toBe(origin.x + origin.width)
  })

  it('clamps out-of-viewport rect after external monitor removal or container shrink', () => {
    const offscreen = { x: 1800, y: 950, width: 420, height: 300 }
    const recovered = clampRectToBounds(offscreen, { width: 390, height: 600 }, { minWidth: 200, minHeight: 120 })

    expect(recovered.width).toBe(390)
    expect(recovered.x).toBe(0)
    expect(recovered.y + recovered.height).toBeLessThanOrEqual(600)
  })

  it('restores origin on Escape cancel and prevents late lostpointercapture from rolling back commit', () => {
    const origin = { x: 100, y: 100, width: 240, height: 180 }
    const s1 = startDragSession(origin)
    s1.preview = { x: 320, y: 220, width: 240, height: 180 }

    const cancelled = cancelDragSession(s1)
    expect(cancelled.rect).toEqual(origin)
    expect(cancelled.session.committed).toBe(false)

    const s2 = startDragSession(origin)
    s2.preview = { x: 320, y: 220, width: 240, height: 180 }
    const committed = commitDragSession(s2)
    expect(committed.rect.x).toBe(320)

    const afterLateCancel = cancelDragSession(committed.session)
    expect(afterLateCancel.rect.x).toBe(320)
  })
})
