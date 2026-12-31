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
