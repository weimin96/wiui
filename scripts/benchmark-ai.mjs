import { createAIStore, reduceAIEvents } from '../packages/ui/dist/index.js'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectEnvironmentInfo, formatBytes, quantile, summarizeHeapDeltas } from './perf-stats.mjs'

const rootDir = fileURLToPath(new URL('../', import.meta.url))

// Fail closed if run without --expose-gc: never silently skip the memory gate.
assert.equal(typeof global.gc, 'function', 'benchmark-ai.mjs requires node --expose-gc (run via pnpm check:performance)')

const environment = collectEnvironmentInfo('node-reducer-only')
console.log('AI benchmark environment (本机实测，非跨设备排名):', environment)

const events = Array.from({ length: 5000 }, (_, seq) => ({
  type: 'message.delta', seq, sessionId: 's', messageId: 'm', eventId: String(seq), chunk: 'a',
}))

const batchTimings = []
for (const size of [1, 16, 50, events.length]) {
  const times = []
  for (let run = 0; run < 10; run++) {
    let state = createAIStore('s')
    const start = performance.now()
    for (let i = 0; i < events.length; i += size) {
      state = reduceAIEvents(state, events.slice(i, i + size))
    }
    if (run >= 2) times.push(performance.now() - start)
    assert.equal(state.sessions.s.messages[0].content.length, events.length)
  }
  const sorted = [...times].sort((a, b) => a - b)
  const entry = {
    batchSize: size,
    measuredRuns: times.length,
    medianMs: quantile(sorted, 0.5),
    p95Ms: quantile(sorted, 0.95),
    minMs: sorted[0],
    maxMs: sorted[sorted.length - 1],
  }
  batchTimings.push(entry)
  console.log(`events/batch ${size}: median ${entry.medianMs.toFixed(2)} ms (p95 ${entry.p95Ms.toFixed(2)}, min ${entry.minMs.toFixed(2)}, max ${entry.maxMs.toFixed(2)})`)
}

// Multi-round heap measurement: each round builds a 500-turn session through GC, then drops it.
// Snapshot retention and leaks have different budgets because seenEvents intentionally retains all event IDs.
function gcHeap() {
  global.gc()
  return process.memoryUsage().heapUsed
}

function conversation(turns) {
  let state = createAIStore('session')
  for (let turn = 0; turn < turns; turn++) {
    const messageId = String(turn)
    const runId = 'run-' + turn
    const event = (type, seq) => ({
      sessionId: 'session', messageId, runId, type, seq, eventId: String(seq),
    })
    const start = { ...event('message.start', 0), role: 'assistant', runGeneration: 1 }
    const chunks = Array.from({ length: 100 }, (_, i) => ({
      ...event('message.delta', i + 1), chunk: String(i) + ' ',
    }))
    const done = event('message.done', 101)
    state = reduceAIEvents(state, [start, ...chunks.slice(0, 50), done])
    state = reduceAIEvents(state, [...chunks.slice(50).reverse(), chunks[1], done])
    const message = state.sessions.session.messages[turn]
    assert.equal(message.status, 'completed')
    assert.equal(message.content, chunks.map(c => c.chunk).join(''))
    assert.equal(message.chunks.length, 0)
  }
  assert.equal(state.seenEvents.size, turns * 102)
  return state
}

conversation(50)
const heapSamples = []
for (let round = 0; round < 3; round++) {
  const before = gcHeap()
  const live = (() => {
    const session = conversation(500)
    const size = gcHeap()
    assert.equal(session.sessions.session.messages.length, 500)
    return size
  })()
  const released = gcHeap()
  heapSamples.push({ round: round + 1, liveDelta: live - before, retainedDelta: released - before })
}

const heapSummary = summarizeHeapDeltas(heapSamples)
console.log('500 turns x 3 rounds heap summary:', {
  medianLive: formatBytes(heapSummary.medianLiveDeltaBytes),
  medianRetained: formatBytes(heapSummary.medianRetainedDeltaBytes),
  maxRetained: formatBytes(heapSummary.maxRetainedDeltaBytes),
})
assert(heapSummary.medianLiveDeltaBytes < 128 * 1024 ** 2, 'Median live session exceeded 128 MiB')
assert(heapSummary.medianRetainedDeltaBytes < 8 * 1024 ** 2, 'Median retained heap exceeded 8 MiB after dropping session')
assert(heapSummary.maxRetainedDeltaBytes < 16 * 1024 ** 2, 'Worst retained heap exceeded 16 MiB after dropping session')

const outDir = resolve(rootDir, 'node_modules/.cache/wii-benchmarks')
mkdirSync(outDir, { recursive: true })
writeFileSync(
  resolve(outDir, 'ai-benchmark-report.json'),
  JSON.stringify({ schemaVersion: 1, measuredAt: new Date().toISOString(), environment, batchTimings, heapSamples, heapSummary, passed: true }, null, 2) + '\n',
  'utf8',
)
