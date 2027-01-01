import { TerminalDisplayFilter } from './terminal-vt.js'

const MAX_CHUNK = 64 * 1024
const MAX_PENDING = 1024 * 1024
const MAX_JOBS = 256

type TerminalWriter = {
  write: (data: string, callback: () => void) => void
  reset: () => void
  clear: () => void
}
type Action = { kind: 'write'; data: string | Uint8Array } | { kind: 'reset' } | { kind: 'clear' }
type Job = Action & { cost: number; resolve: () => void; reject: (error: Error) => void }
const errorOf = (error: unknown) => error instanceof Error ? error : new Error(String(error))

/** Preserves byte/text and parser state across chunks; ref operations are
 * serialized against actual renderer parser completion, not against timers. */
export class TerminalWriteQueue {
  private queue: Job[] = []
  private active: Job | null = null
  private pendingCost = 0
  private closed = false
  private filter = new TerminalDisplayFilter()
  private decoder = new TextDecoder()

  constructor(private readonly target: TerminalWriter) {}

  write(data: string | Uint8Array): Promise<void> {
    if (data.length > MAX_CHUNK) return Promise.reject(new Error('Terminal output chunk exceeds 64 KiB'))
    // Copy mutable byte input only after admission; callers can safely reuse it.
    return this.enqueue({ kind: 'write', data }, typeof data === 'string' ? data.length * 2 : data.byteLength)
  }

  reset(): Promise<void> { return this.enqueue({ kind: 'reset' }) }
  clear(): Promise<void> { return this.enqueue({ kind: 'clear' }) }

  private enqueue(action: Action, cost = 0): Promise<void> {
    if (this.closed) return Promise.reject(new Error('Terminal has been disposed'))
    if (this.pendingCost + cost > MAX_PENDING || this.queue.length + Number(Boolean(this.active)) >= MAX_JOBS) {
      return Promise.reject(new Error('Terminal output queue is full; await write() before sending more data'))
    }
    const snapshot = action.kind === 'write' && typeof action.data !== 'string'
      ? { kind: 'write' as const, data: action.data.slice() } : action
    return new Promise((resolve, reject) => {
      this.pendingCost += cost
      this.queue.push({ ...snapshot, cost, resolve, reject })
      this.pump()
    })
  }

  private pump() {
    if (this.closed || this.active) return
    const job = this.queue.shift()
    if (!job) return
    this.active = job
    const done = (error?: Error) => {
      if (this.active !== job) return
      this.active = null
      this.pendingCost -= job.cost
      if (error) job.reject(error)
      else job.resolve()
      queueMicrotask(() => this.pump())
    }
    try {
      if (job.kind === 'reset') {
        this.decoder = new TextDecoder()
        this.filter.reset()
        this.target.reset()
        done()
      } else if (job.kind === 'clear') {
        // Clear is visual only, not a way to escape an unterminated VT string.
        this.target.clear()
        done()
      } else {
        const text = typeof job.data === 'string'
          ? this.decoder.decode() + job.data : this.decoder.decode(job.data, { stream: true })
        const safe = this.filter.push(text)
        if (safe) this.target.write(safe, () => done())
        else done()
      }
    } catch (error) {
      done(errorOf(error))
    }
  }

  dispose() {
    if (this.closed) return
    this.closed = true
    const error = new Error('Terminal has been disposed')
    this.active?.reject(error)
    this.active = null
    for (const job of this.queue) job.reject(error)
    this.queue.length = 0
    this.pendingCost = 0
    this.filter.reset()
    this.decoder = new TextDecoder()
  }
}
