import { expect, test, type Page } from '@playwright/test'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo, Socket } from 'node:net'
import { buildAIRuntimeFixtureBundle } from '../scripts/ai-runtime-fixture-bundle.mjs'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'content-type,last-event-id',
}

function normalDeltaText(seq: number): string {
  return `<seg${seq}>中文流式增量🚀🌟</seg${seq}>`
}

function flakyDeltaText(seq: number): string {
  return `<flaky:${seq}>断线重放恢复正文🚀</flaky:${seq}>`
}

function slowDeltaText(seq: number): string {
  return `<slow:${seq}>慢速生成片段${seq}🌟</slow:${seq}>`
}

function sseEventFrame(event: Record<string, unknown>, id?: string): string {
  return `${id !== undefined ? `id: ${id}\n` : ''}data: ${JSON.stringify(event)}\n\n`
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise(resolve => {
    const chunks: Buffer[] = []
    req.on('data', chunk => chunks.push(Buffer.from(chunk)))
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
    req.on('close', () => {
      if (!req.complete) resolve({})
    })
  })
}

type ControlState = {
  flakyRequests: Array<{ attempt: number; resume?: { lastEventId?: string; lastSeq: number } }>
  slowCloseCount: number
}

function startSseServer(): Promise<{
  server: Server
  baseUrl: string
  state: ControlState
  close: () => Promise<void>
}> {
  const state: ControlState = { flakyRequests: [], slowCloseCount: 0 }
  const sockets = new Set<Socket>()

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders)
      res.end()
      return
    }
    if (url.pathname === '/__control__') {
      res.writeHead(200, { ...corsHeaders, 'Content-Type': 'application/json' })
      res.end(JSON.stringify(state))
      return
    }

    if (url.pathname === '/sse/normal') {
      void handleNormal(req, res)
      return
    }
    if (url.pathname === '/sse/flaky') {
      void handleFlaky(req, res)
      return
    }
    if (url.pathname === '/sse/slow') {
      handleSlow(req, res)
      return
    }
    if (url.pathname === '/sse/fail') {
      res.writeHead(400, { ...corsHeaders, 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'bad_prompt_rejected_by_upstream' }))
      return
    }
    res.writeHead(404, corsHeaders)
    res.end('not found')
  })

  server.on('connection', socket => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })

  async function writeBytesSafely(res: ServerResponse, buf: Buffer): Promise<boolean> {
    if (res.destroyed || res.writableEnded) return false
    return new Promise<boolean>(resolve => {
      res.write(buf, err => {
        resolve(!err && !res.destroyed)
      })
    })
  }

  /** Sends a UTF-8 SSE frame split at continuation bytes so multi-byte characters span TCP writes. */
  async function writeSlicedFrame(res: ServerResponse, frame: string, isClosed: () => boolean): Promise<boolean> {
    const buf = Buffer.from(frame, 'utf8')
    const cutPoints: number[] = [0]
    for (let i = 3; i < buf.length - 3; i++) {
      // Continuation byte of a multi-byte UTF-8 sequence: cutting here splits a character across writes.
      if ((buf[i]! & 0xc0) === 0x80 && cutPoints.length < 3) {
        if (i - cutPoints[cutPoints.length - 1]! >= 2) cutPoints.push(i)
      }
    }
    cutPoints.push(buf.length)
    cutPoints.sort((a, b) => a - b)
    const uniqueCuts = [...new Set(cutPoints)]
    for (let i = 0; i < uniqueCuts.length - 1; i++) {
      if (isClosed() || res.destroyed) return false
      const slice = buf.subarray(uniqueCuts[i]!, uniqueCuts[i + 1]!)
      const ok = await writeBytesSafely(res, slice)
      if (!ok) return false
      if (i < uniqueCuts.length - 2) await delay(3)
    }
    return !isClosed() && !res.destroyed
  }

  async function handleNormal(req: IncomingMessage, res: ServerResponse) {
    const body = await readBody(req)
    const sessionId = String(body.sessionId ?? 's')
    const messageId = String(body.messageId ?? 'm')
    const runId = String(body.runId ?? 'r')
    const runGeneration = Number(body.runGeneration ?? 1)
    res.writeHead(200, {
      ...corsHeaders,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    })
    res.flushHeaders()

    let closed = false
    const markClosed = () => {
      closed = true
    }
    res.on('close', markClosed)
    req.on('aborted', markClosed)

    const isClosed = () => closed || res.destroyed || res.writableEnded
    const totalDeltas = 14
    // Include server `message.start` at seq 0 echoing request runId/runGeneration (coexists with local seq 0 start).
    const serverStart = sseEventFrame(
      {
        type: 'message.start',
        sessionId,
        eventId: `${runId}:server-start`,
        messageId,
        runId,
        runGeneration,
        role: 'assistant',
        seq: 0,
      },
      's-start',
    )
    if (!(await writeSlicedFrame(res, serverStart, isClosed))) return

    for (let seq = 1; seq <= totalDeltas; seq++) {
      if (isClosed()) return
      const frame = sseEventFrame(
        {
          type: 'message.delta',
          sessionId,
          eventId: `${runId}:delta:${seq}`,
          messageId,
          runId,
          seq,
          chunk: normalDeltaText(seq),
        },
        `s-${seq}`,
      )
      // Interleave a keepalive comment frame to verify comments never split content frames.
      if (seq % 4 === 0) {
        if (!(await writeSlicedFrame(res, ': keepalive-ping\n\n', isClosed))) return
      }
      if (!(await writeSlicedFrame(res, frame, isClosed))) return
      await delay(14)
    }
    if (isClosed()) return
    // Omit `message.done` and finish with `[DONE]` -> runtime synthesizes terminal message.done on clean stream end.
    if (!(await writeSlicedFrame(res, 'data: [DONE]\n\n', isClosed))) return
    if (!res.writableEnded && !res.destroyed) res.end()
  }

  async function handleFlaky(req: IncomingMessage, res: ServerResponse) {
    const body = await readBody(req)
    const sessionId = String(body.sessionId ?? 's')
    const messageId = String(body.messageId ?? 'm')
    const runId = String(body.runId ?? 'r')
    const attempt = Number(body.attempt ?? 1)
    const resume = body.resume as { lastEventId?: string; lastSeq: number } | undefined
    state.flakyRequests.push({
      attempt,
      ...(resume !== undefined ? { resume: { ...(resume.lastEventId !== undefined ? { lastEventId: resume.lastEventId } : {}), lastSeq: resume.lastSeq } } : {}),
    })

    res.writeHead(200, {
      ...corsHeaders,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    })
    res.flushHeaders()

    let closed = false
    res.on('close', () => {
      closed = true
    })

    const sendSeq = async (seq: number): Promise<boolean> => {
      if (closed || res.destroyed || res.writableEnded) return false
      const frame = sseEventFrame(
        {
          type: 'message.delta',
          sessionId,
          eventId: `${runId}:flaky:${seq}`,
          messageId,
          runId,
          seq,
          chunk: flakyDeltaText(seq),
        },
        `f-${seq}`,
      )
      const ok = await writeSlicedFrame(res, frame, () => closed)
      if (!ok) return false
      await delay(10)
      return !closed
    }

    if (attempt === 1) {
      for (let seq = 1; seq <= 4; seq++) {
        if (!(await sendSeq(seq))) return
      }
      // Give the browser client time to consume seq 1..4, then forcibly kill the TCP socket mid-chunked-stream.
      await delay(80)
      if (!closed && !res.destroyed) {
        res.socket?.destroy()
      }
      return
    }

    // Reconnect attempt: resume from cursor minus overlap so replayed eventIds (seq lastSeq-2..lastSeq) are deduped.
    const lastSeq = resume?.lastSeq ?? 4
    const fromSeq = Math.max(1, lastSeq - 2)
    for (let seq = fromSeq; seq <= 10; seq++) {
      if (!(await sendSeq(seq))) return
    }
    if (closed || res.destroyed) return
    await writeBytesSafely(
      res,
      Buffer.from(
        sseEventFrame({
          type: 'message.done',
          sessionId,
          eventId: `${runId}:flaky:done`,
          messageId,
          runId,
          seq: 11,
        }) + 'data: [DONE]\n\n',
        'utf8',
      ),
    )
    if (!res.writableEnded && !res.destroyed) res.end()
  }

  function handleSlow(req: IncomingMessage, res: ServerResponse) {
    void readBody(req).then(body => {
      const sessionId = String(body.sessionId ?? 's')
      const messageId = String(body.messageId ?? 'm')
      const runId = String(body.runId ?? 'r')
      if (res.destroyed || res.writableEnded) return
      res.writeHead(200, {
        ...corsHeaders,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      })
      res.flushHeaders()

      let seq = 0
      let endedNormally = false
      const timer = setInterval(() => {
        if (res.destroyed || res.writableEnded) {
          clearInterval(timer)
          return
        }
        seq += 1
        res.write(
          sseEventFrame(
            {
              type: 'message.delta',
              sessionId,
              eventId: `${runId}:slow:${seq}`,
              messageId,
              runId,
              seq,
              chunk: slowDeltaText(seq),
            },
            `slow-${seq}`,
          ),
        )
        // Stream for up to ~5 seconds before natural completion if never stopped.
        if (seq >= 95) {
          clearInterval(timer)
          endedNormally = true
          res.write(
            sseEventFrame({
              type: 'message.done',
              sessionId,
              eventId: `${runId}:slow:done`,
              messageId,
              runId,
              seq: seq + 1,
            }) + 'data: [DONE]\n\n',
          )
          res.end()
        }
      }, 50)

      let countedClose = false
      const onClose = () => {
        clearInterval(timer)
        if (!endedNormally && !countedClose) {
          countedClose = true
          state.slowCloseCount += 1
        }
      }
      res.on('close', onClose)
      res.socket?.on('close', onClose)
    })
  }

  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
        state,
        close: () =>
          new Promise<void>((res, rej) => {
            for (const s of sockets) s.destroy()
            server.closeAllConnections?.()
            server.close(err => (err ? rej(err) : res()))
          }),
      })
    })
  })
}

type Bundle = { css: string[]; js: string[] }
let cachedBundle: Promise<Bundle> | null = null
function getBundle(): Promise<Bundle> {
  if (!cachedBundle) cachedBundle = buildAIRuntimeFixtureBundle()
  return cachedBundle
}

async function mountFixture(page: Page, baseUrl: string): Promise<string[]> {
  const pageErrors: string[] = []
  page.on('pageerror', err => pageErrors.push(err.message))
  await page.setContent('<!doctype html><html><head></head><body><div id="root"></div></body></html>')
  const bundle = await getBundle()
  for (const css of bundle.css) await page.addStyleTag({ content: css })
  await page.evaluate(url => {
    ;(window as unknown as { __AI_RUNTIME_BASE_URL__?: string }).__AI_RUNTIME_BASE_URL__ = url
  }, baseUrl)
  for (const js of bundle.js) await page.addScriptTag({ content: js })
  await page.locator('[data-testid="normal-start"]').waitFor({ state: 'visible', timeout: 15000 })
  return pageErrors
}

async function fetchControl(baseUrl: string): Promise<ControlState> {
  const resp = await fetch(`${baseUrl}/__control__`)
  return (await resp.json()) as ControlState
}

test.describe('AI conversation stream runtime over real HTTP SSE across engines', () => {
  let sse: Awaited<ReturnType<typeof startSseServer>>

  test.beforeAll(async () => {
    sse = await startSseServer()
    await getBundle()
  })

  test.afterAll(async () => {
    await sse?.close()
  })

  test('normal multi-byte byte-sliced SSE stream completes and renders inside virtualized ChatTranscript', async ({ page }) => {
    const pageErrors = await mountFixture(page, sse.baseUrl)
    // Initial page already has 70 static + 1 live = 71 children -> auto virtualization active.
    const transcript = page.locator('[data-testid="normal-transcript"] .wii-chat-transcript')
    await expect(transcript).toHaveAttribute('data-virtualized', '')

    await page.locator('[data-testid="normal-start"]').click()
    await expect(page.locator('[data-testid="normal-status"]')).toHaveText('streaming')

    const expected = Array.from({ length: 14 }, (_, i) => normalDeltaText(i + 1)).join('')
    await expect(page.locator('[data-testid="normal-status"]')).toHaveText('completed', { timeout: 15000 })
    await expect(page.locator('[data-testid="normal-content"]')).toHaveText(expected)
    await expect(page.locator('[data-testid="normal-connection"]')).toHaveText('connected')
    await expect(page.locator('[data-testid="normal-error"]')).toHaveText('')
    await expect(page.locator('[data-testid="normal-active-run"]')).toHaveText('none')
    await expect(page.locator('[data-testid="normal-run-count"]')).toHaveText('1')

    // ChatTranscript renders the streaming ChatMessage with full content while keeping bounded DOM nodes.
    const liveItem = page.locator('[data-testid="normal-transcript"] .live-ai-message')
    await expect(liveItem).toContainText(expected)
    await expect.poll(() => transcript.locator('[data-virtual-transcript-item]').count()).toBeLessThan(40)
    expect(await transcript.locator('[data-virtual-transcript-item]').count()).toBeGreaterThan(3)
    expect(pageErrors).toEqual([])
  })

  test('flaky socket destroy auto-retries with Last-Event-ID/lastSeq resume and dedupes replay without duplicates', async ({ page }) => {
    const pageErrors = await mountFixture(page, sse.baseUrl)
    await page.locator('[data-testid="flaky-start"]').click()

    await expect(page.locator('[data-testid="flaky-status"]')).toHaveText('completed', { timeout: 20000 })
    const expected = Array.from({ length: 10 }, (_, i) => flakyDeltaText(i + 1)).join('')
    await expect(page.locator('[data-testid="flaky-content"]')).toHaveText(expected)
    await expect(page.locator('[data-testid="flaky-connection"]')).toHaveText('connected')
    await expect(page.locator('[data-testid="flaky-error"]')).toHaveText('')
    await expect(page.locator('[data-testid="flaky-active-run"]')).toHaveText('none')

    const control = await fetchControl(sse.baseUrl)
    const firstAttempts = control.flakyRequests.filter(r => r.attempt === 1)
    const secondAttempts = control.flakyRequests.filter(r => r.attempt === 2)
    expect(firstAttempts.length).toBeGreaterThanOrEqual(1)
    expect(secondAttempts.length).toBeGreaterThanOrEqual(1)
    expect(secondAttempts[0]!.resume?.lastSeq).toBe(4)
    expect(secondAttempts[0]!.resume?.lastEventId).toBe('f-4')

    const history = await page.evaluate(() => window.__AI_RUNTIME_CONN_HISTORY__?.flaky ?? [])
    expect(history).toContain('reconnecting')
    expect(history[history.length - 1]).toBe('connected')
    expect(pageErrors).toEqual([])
  })

  test('slow stream stops immediately on Stop click, keeps prior content and closes server connection', async ({ page }) => {
    const pageErrors = await mountFixture(page, sse.baseUrl)
    await page.locator('[data-testid="slow-start"]').click()

    await expect
      .poll(async () => (await page.locator('[data-testid="slow-content"]').textContent()) ?? '')
      .toContain('<slow:2>')
    await expect(page.locator('[data-testid="slow-status"]')).toHaveText('streaming')

    await page.locator('[data-testid="slow-stop"]').click()
    await expect(page.locator('[data-testid="slow-status"]')).toHaveText('stopped')
    const stoppedContent = (await page.locator('[data-testid="slow-content"]').textContent()) ?? ''
    expect(stoppedContent).toContain('<slow:1>')
    expect(stoppedContent).toContain('<slow:2>')
    await expect(page.locator('[data-testid="slow-connection"]')).toHaveText('connected')
    await expect(page.locator('[data-testid="slow-active-run"]')).toHaveText('none')
    await expect(page.locator('[data-testid="slow-error"]')).toHaveText('')

    // While server keeps emitting every 50ms for 5s, client content must stay byte-identical after stop.
    await page.waitForTimeout(350)
    expect((await page.locator('[data-testid="slow-content"]').textContent()) ?? '').toBe(stoppedContent)
    await expect
      .poll(async () => (await fetchControl(sse.baseUrl)).slowCloseCount, { timeout: 5000 })
      .toBeGreaterThanOrEqual(1)
    expect(pageErrors).toEqual([])
  })

  test('HTTP 400 rejection converges to stopped/disconnected with visible transport error instead of stuck streaming', async ({ page }) => {
    const pageErrors = await mountFixture(page, sse.baseUrl)
    await page.locator('[data-testid="fail-start"]').click()

    await expect(page.locator('[data-testid="fail-status"]')).toHaveText('stopped', { timeout: 10000 })
    await expect(page.locator('[data-testid="fail-connection"]')).toHaveText('disconnected')
    await expect(page.locator('[data-testid="fail-active-run"]')).toHaveText('none')
    await expect(page.locator('[data-testid="fail-error"]')).toContainText('400')
    await expect(page.locator('[data-testid="fail-error"]')).toContainText('bad_prompt_rejected_by_upstream')
    expect(pageErrors).toEqual([])
  })
})
