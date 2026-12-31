import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
type StatsModule = {
  quantile: (sorted: number[], q: number) => number
  summarizeRounds: (rounds: Array<{ steps: number; median: number; p95: number; peak: number }>) => {
    rounds: number
    medianOfP95Ms: number
    minRoundP95Ms: number
    maxRoundP95Ms: number
    peakDomMax: number
  }
  summarizeHeapDeltas: (deltas: Array<{ liveDelta: number; retainedDelta: number }>) => {
    medianLiveDeltaBytes: number
    medianRetainedDeltaBytes: number
    maxRetainedDeltaBytes: number
  }
  collectEnvironmentInfo: (chromiumVersion?: string) => {
    os: string
    cpuCores: number
    node: string
    chromium: string
  }
}
const stats = (await import(pathToFileURL(resolve(root, 'scripts/perf-stats.mjs')).href)) as StatsModule

describe('local performance gate statistics', () => {
  it('computes quantiles and multi-round spread instead of single-pass numbers', () => {
    expect(stats.quantile([10, 20, 30, 40], 0.5)).toBe(25)
    expect(stats.quantile([1, 2, 3, 4, 5], 0.95)).toBeCloseTo(4.8, 6)
    expect(() => stats.quantile([], 0.5)).toThrow()

    const summary = stats.summarizeRounds([
      { steps: 50, median: 20, p95: 40, peak: 18 },
      { steps: 50, median: 22, p95: 42, peak: 19 },
      { steps: 50, median: 21, p95: 41, peak: 17 },
      { steps: 50, median: 24, p95: 44, peak: 20 },
      { steps: 50, median: 23, p95: 43, peak: 18 },
    ])
    expect(summary.rounds).toBe(5)
    expect(summary.medianOfP95Ms).toBe(42)
    expect(summary.minRoundP95Ms).toBe(40)
    expect(summary.maxRoundP95Ms).toBe(44)
    expect(summary.peakDomMax).toBe(20)

    const heap = stats.summarizeHeapDeltas([
      { liveDelta: 60, retainedDelta: 1 },
      { liveDelta: 70, retainedDelta: 2 },
      { liveDelta: 80, retainedDelta: 10 },
    ])
    expect(heap.medianLiveDeltaBytes).toBe(70)
    expect(heap.medianRetainedDeltaBytes).toBe(2)
    expect(heap.maxRetainedDeltaBytes).toBe(10)
  })

  it('collects explicit local machine and runtime environment metadata', () => {
    const env = stats.collectEnvironmentInfo('131.0.0.0')
    expect(env.os).toBeTruthy()
    expect(env.cpuCores).toBeGreaterThan(0)
    expect(env.node).toBe(process.version)
    expect(env.chromium).toBe('131.0.0.0')
  })
})
