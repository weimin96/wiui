/**
 * Pure statistics helpers for local performance gates. Multi-round aggregation avoids
 * treating a single lucky/noisy run as a durable performance number.
 */
import os from 'node:os'
import { execFileSync } from 'node:child_process'

export function quantile(sortedValues, q) {
  if (!Array.isArray(sortedValues) || sortedValues.length === 0) {
    throw new Error('quantile requires a non-empty numeric array')
  }
  const sorted = [...sortedValues].sort((a, b) => a - b)
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function summarizeRounds(rounds) {
  if (!Array.isArray(rounds) || rounds.length === 0) {
    throw new Error('summarizeRounds requires at least one round')
  }
  const medians = rounds.map(r => r.median).sort((a, b) => a - b)
  const p95s = rounds.map(r => r.p95).sort((a, b) => a - b)
  const peaks = rounds.map(r => r.peak)
  return {
    rounds: rounds.length,
    stepsPerRound: rounds[0].steps,
    medianOfMediansMs: quantile(medians, 0.5),
    medianOfP95Ms: quantile(p95s, 0.5),
    minRoundP95Ms: p95s[0],
    maxRoundP95Ms: p95s[p95s.length - 1],
    peakDomMax: Math.max(...peaks),
    minViewportCoverage: Math.min(...rounds.map(r => r.minCoverage ?? 1)),
  }
}

export function summarizeHeapDeltas(deltas) {
  if (!Array.isArray(deltas) || deltas.length === 0) {
    throw new Error('summarizeHeapDeltas requires at least one sample')
  }
  const live = deltas.map(d => d.liveDelta).sort((a, b) => a - b)
  const retained = deltas.map(d => d.retainedDelta).sort((a, b) => a - b)
  return {
    samples: deltas.length,
    medianLiveDeltaBytes: quantile(live, 0.5),
    medianRetainedDeltaBytes: quantile(retained, 0.5),
    maxRetainedDeltaBytes: retained[retained.length - 1],
  }
}

export function collectEnvironmentInfo(browserVersion) {
  let osVersion = `${os.type()} ${os.release()}`
  try {
    if (process.platform === 'darwin') {
      osVersion = `macOS ${execFileSync('sw_vers', ['-productVersion'], { encoding: 'utf8', timeout: 2000 }).trim()} (kernel ${os.release()})`
    }
  } catch {
    // Fallback to kernel release when sw_vers is unavailable.
  }
  const cpus = os.cpus()
  return {
    os: osVersion,
    arch: os.arch(),
    cpuModel: cpus[0]?.model ?? 'unknown',
    cpuCores: cpus.length,
    totalMemoryGiB: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
    node: process.version,
    chromium: browserVersion ?? 'unknown',
  }
}

export function formatBytes(value) {
  return `${(value / (1024 * 1024)).toFixed(2)} MiB`
}
