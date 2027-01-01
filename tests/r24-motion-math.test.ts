import { describe, expect, it } from 'vitest'
import { cubicBezier, easings, stepSpring } from '@weimin96/wiui-interaction'

describe('R24 motion math', () => {
  it('cubicBezier matches linear identity and symmetric ease endpoints', () => {
    const linear = cubicBezier(0, 0, 1, 1)
    expect(linear(0)).toBe(0)
    expect(linear(0.25)).toBeCloseTo(0.25, 5)
    expect(linear(0.5)).toBe(0.5)
    expect(linear(1)).toBe(1)

    const ease = cubicBezier(0.42, 0, 0.58, 1)
    expect(ease(0)).toBe(0)
    expect(ease(0.5)).toBeCloseTo(0.5, 3)
    expect(ease(1)).toBe(1)
    expect(ease(0.1)).toBeLessThan(0.1)
    expect(ease(0.9)).toBeGreaterThan(0.9)
  })

  it('supports overshoot y values and clamps x outside the unit interval', () => {
    const springy = easings.spring
    expect(springy(-1)).toBe(0)
    expect(springy(2)).toBe(1)
    const values = Array.from({ length: 20 }, (_, index) => springy(index / 20))
    expect(Math.max(...values)).toBeGreaterThan(1)
    expect(values.every(value => Number.isFinite(value))).toBe(true)
    // x parameter clamps are safe even for invalid control coordinates.
    const safe = cubicBezier(-2, 0, 3, 1)
    expect(safe(0.5)).toBeGreaterThan(0)
    expect(safe(1)).toBe(1)
  })

  it('stepSpring converges deterministically and respects damping', () => {
    let state = { position: 0, velocity: 0 }
    const dt = 1 / 60
    let maxPosition = 0
    for (let i = 0; i < 180; i += 1) {
      state = stepSpring(state, 1, dt, { stiffness: 220, damping: 24, mass: 1 })
      maxPosition = Math.max(maxPosition, state.position)
    }
    expect(state.position).toBeCloseTo(1, 3)
    expect(Math.abs(state.velocity)).toBeLessThan(0.01)
    expect(maxPosition).toBeGreaterThanOrEqual(1)

    const unchanged = stepSpring({ position: 0.2, velocity: 0.3 }, 1, 0)
    expect(unchanged).toEqual({ position: 0.2, velocity: 0.3 })
  })
})
