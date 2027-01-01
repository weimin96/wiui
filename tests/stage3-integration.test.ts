import { describe, expect, it } from 'vitest'
import {
  DataGrid,
  DockLayout,
  MultiObjectInspector,
  createAIStreamRuntime,
  createFetchStreamTransport,
  createSSEDecoder,
  useAIConversation,
} from '@weimin96/wiui'
import {
  createDockTree,
  createUndoRedoHistory,
  formatGridTSV,
  normalizeGridRect,
  parseGridTSV,
  reconcileDockTree,
  tileFloatingWindows,
} from '@weimin96/wiui-interaction'

describe('Stage 3 public entry integration', () => {
  it('exports flagship components and AI stream runtime from @weimin96/wiui', () => {
    expect(typeof DataGrid).toBe('function')
    expect(typeof DockLayout).toBe('function')
    expect(typeof MultiObjectInspector).toBe('function')
    expect(typeof createAIStreamRuntime).toBe('function')
    expect(typeof createFetchStreamTransport).toBe('function')
    expect(typeof createSSEDecoder).toBe('function')
    expect(typeof useAIConversation).toBe('function')
  })

  it('exports pure layout, grid, offsets and history primitives from @weimin96/wiui-interaction', () => {
    expect(typeof createDockTree).toBe('function')
    expect(typeof reconcileDockTree).toBe('function')
    expect(typeof tileFloatingWindows).toBe('function')
    expect(typeof formatGridTSV).toBe('function')
    expect(typeof parseGridTSV).toBe('function')
    expect(typeof normalizeGridRect).toBe('function')
    expect(typeof createUndoRedoHistory).toBe('function')
    // Grid pure helpers can directly consume layout-independent offsets and selection math.
    expect(normalizeGridRect({ row: 3, col: 2 }, { row: 1, col: 0 })).toEqual({
      rowStart: 1, rowEnd: 3, colStart: 0, colEnd: 2,
    })
    expect(parseGridTSV(formatGridTSV([['甲', 'b'], ['c', 'd']]))).toEqual([['甲', 'b'], ['c', 'd']])
    expect(reconcileDockTree(createDockTree(['a']), ['a', 'b'])?.type).toBe('group')
  })

  it('runs a minimal stream through the public AI stream runtime factory', async () => {
    const decoder = createSSEDecoder()
    expect(decoder.push('data: {"type":"x"}\n\n')).toHaveLength(1)

    const runtime = createAIStreamRuntime({
      transport: async () => ({
        async *[Symbol.asyncIterator]() {
          yield new TextEncoder().encode(
            'id: e1\ndata: {"type":"message.delta","sessionId":"s","messageId":"m","runId":"r1","eventId":"ev1","seq":1,"chunk":"你好"}\n\n',
          )
          yield new TextEncoder().encode('data: [DONE]\n\n')
        },
      }),
    })
    runtime.start({ sessionId: 's', messageId: 'm', runId: 'r1' })
    // Give async iteration microtasks a tick to complete.
    await new Promise(resolve => setTimeout(resolve, 20))
    runtime.flush()
    const state = runtime.getState()
    const message = state.sessions.s?.messages.find(m => m.id === 'm')
    expect(message?.content).toBe('你好')
    expect(message?.status).toBe('completed')
    runtime.dispose()
  })
})
