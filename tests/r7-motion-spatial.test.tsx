import { describe, expect, it } from 'vitest'
import {
  buildContainerSnapCandidates,
  buildElementSnapCandidates,
  computeSnap,
} from '../packages/interaction/src/index.js'

describe('R7 peer-to-peer magnetic snapping', () => {
  it('snaps a moving FloatingWindow flush against a sibling window edge with locked guide', () => {
    const bounds = { width: 1000, height: 600 }
    const peer = { id: 'win-peer', rect: { x: 400, y: 100, width: 240, height: 180 } }
    const candidates = [
      ...buildContainerSnapCandidates(bounds),
      ...buildElementSnapCandidates([peer]),
    ]

    // Moving window is 5px away from peer's left edge (x + width = 395 vs peer.x = 400)
    const snapped = computeSnap(
      { x: 195, y: 110, width: 200, height: 160 },
      { bounds, candidates },
    )

    expect(snapped.status.x).toBe('locked')
    expect(snapped.rect.x).toBe(200) // 200 + 200 === 400 (flush against peer left)
    expect(snapped.guides.some(g => g.axis === 'x' && g.state === 'locked' && g.position === 400)).toBe(true)

    // Alt key bypasses peer snapping cleanly
    const bypassed = computeSnap(
      { x: 195, y: 110, width: 200, height: 160 },
      { bounds, candidates, altKey: true },
    )
    expect(bypassed.rect.x).toBe(195)
    expect(bypassed.guides).toHaveLength(0)
  })
})
