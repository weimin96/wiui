import { createAIStore, reduceAIEvents } from '../packages/ui/dist/index.js'
import assert from 'node:assert/strict'

const events = Array.from({ length: 5000 }, (_, seq) => ({
  type: 'message.delta', seq, sessionId: 's', messageId: 'm', eventId: String(seq), chunk: 'a',
}))

for (const size of [1, 16, 50, events.length]) {
  const times = []
  for (let run = 0; run < 6; run++) {
    let state = createAIStore('s')
    const start = performance.now()
    for (let i = 0; i < events.length; i += size) {
      state = reduceAIEvents(state, events.slice(i, i + size))
    }
    if (run) times.push(performance.now() - start)
    assert.equal(state.sessions.s.messages[0].content.length, events.length)
  }
  console.log('events/batch', size, 'median ms', times.sort((a, b) => a - b)[2].toFixed(2))
}

// Keep the live session through GC, then release it. Snapshot retention and leaks
// have different budgets because seenEvents intentionally retains all event IDs.
function heap() {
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

function liveHeap() {
  const session = conversation(500)
  const size = heap()
  assert.equal(session.sessions.session.messages.length, 500)
  return size
}

if (global.gc) {
  conversation(50)
  const before = heap()
  const live = liveHeap()
  const released = heap()
  console.log('500 turns, 51000 unique events, heap bytes', { before, live, released })
  assert(live - before < 128 * 1024 ** 2, 'Long session exceeded 128 MiB')
  assert(released - before < 8 * 1024 ** 2, 'Retained more than 8 MiB after dropping session')
}
