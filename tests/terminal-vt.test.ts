import { describe, expect, it } from 'vitest'
import { TerminalDisplayFilter, validateTerminalPaste } from '../packages/ui/src/components/terminal-vt.js'

const e = '\x1b'
const st = `${e}\\`
function filtered(chunks: string[]) {
  const filter = new TerminalDisplayFilter()
  return chunks.map(part => filter.push(part)).join('')
}

describe('strict streaming terminal display filter', () => {
  it('preserves printable/CJK, ANSI color/cursor/erase, standard TUI alt-screen and safe keyboard display modes across all boundaries', () => {
    const display = `hello 世界🙂\r\n\b\t${e}[38:2::1:2:3mcolor${e}[0m${e}[2J${e}[4;8H${e}[?25l${e}[?1;1049;2004h${e}(0q${e}(B${e}7${e}8${e}[?1049l`
    expect(filtered([...display])).toBe(display)
    for (let i = 0; i <= display.length; i++) expect(filtered([display.slice(0, i), display.slice(i)])).toBe(display)
  })

  it('drops all clipboard/title/hyperlink/palette/other OSC, DCS, APC, PM, SOS, device/status/window replies and unsafe focus/mouse modes', () => {
    const unsafe = [
      `${e}]52;c;QUJD\x07`, `${e}]0;title${st}`, `${e}]8;;https://example.invalid${st}`, `${e}]10;?${st}`,
      `${e}P$qm${st}`, `${e}_opaque${st}`, `${e}^opaque${st}`, `${e}Xopaque${st}`,
      `${e}[6n`, `${e}[?6n`, `${e}[c`, `${e}[>c`, `${e}Z`, `${e}[18t`, `${e}[?25$p`,
      `${e}[?1000h`, `${e}[?1004h`, `${e}[?1006h`, `${e}[?3h`, `${e}[?12h`, `${e}[?1;1004h`,
      '\u009b6n', '\u009d52;c;QUJD\u009c', '\u0090payload\u009c', '\u009fopaque\u009c',
      '\u202e', '\u2066', '\u200f', '\x07', '\x00', '\x7f',
    ].join('')
    const input = `start${unsafe}end`
    expect(filtered([...input])).toBe('startend')
    for (let i = 0; i <= input.length; i++) expect(filtered([input.slice(0, i), input.slice(i)])).toBe('startend')
  })

  it('never leaks unterminated strings or oversized/malformed sequences, recovers after proper terminators and clears state on reset', () => {
    const filter = new TerminalDisplayFilter()
    expect(filter.push(`begin${e}]52;${'x'.repeat(200_000)}`)).toBe('begin')
    expect(filter.push(`hidden${e}[31mstill hidden`)).toBe('')
    expect(filter.push(e)).toBe('')
    expect(filter.push('\\end')).toBe('end')
    expect(filter.push(`${e}[${'9'.repeat(850)}m${e}[31mvisible`)).toBe(`${e}[31mvisible`)
    expect(filter.push(`${e}[999999999999P${e}[?1;1004h${e}[mOK`)).toBe(`${e}[mOK`)
    expect(filter.push(`${e}Punterminated`)).toBe('')
    filter.reset()
    expect(filter.push('fresh')).toBe('fresh')
  })

  it('paste accepts safe local plain text and rejects shell-enter/control/bidi and oversize UTF-8', () => {
    expect(validateTerminalPaste('echo 你好 🙂')).toBeNull()
    for (const bad of ['ls\nrm', 'x\r', 'x\t', 'x\x1b[1A', 'x\u009b', 'x\u202e', 'x\u2066', 'x\x7f']) {
      expect(validateTerminalPaste(bad)).toBe('unsafe-paste')
    }
    expect(validateTerminalPaste('中'.repeat(2731))).toBe('too-large')
    expect(validateTerminalPaste('a'.repeat(8192))).toBeNull()
    expect(validateTerminalPaste('a'.repeat(8192), 12)).toBe('too-large')
    expect(validateTerminalPaste('a'.repeat(8180), 12)).toBeNull()
  })
})

import { TerminalWriteQueue } from '../packages/ui/src/components/terminal-queue.js'

function writer() {
  const chunks: string[] = []
  const callbacks: Array<() => void> = []
  const operations: string[] = []
  const queue = new TerminalWriteQueue({
    write: (data, callback) => { chunks.push(data); callbacks.push(callback); operations.push('write') },
    reset: () => { operations.push('reset') },
    clear: () => { operations.push('clear') },
  })
  return { queue, chunks, callbacks, operations }
}

describe('terminal write queue', () => {
  it('gates write promises on parser callbacks, preserves split UTF-8 and serializes reset/clear as barriers', async () => {
    const { queue, chunks, callbacks, operations } = writer()
    const bytes = new TextEncoder().encode('汉')
    await queue.write(bytes.slice(0, 1))
    let completed = false
    const part = queue.write(bytes.slice(1)).then(() => { completed = true })
    const reset = queue.reset()
    const fresh = queue.write('fresh')
    expect(chunks).toEqual(['汉'])
    expect(completed).toBe(false)
    callbacks.shift()!()
    await part
    await reset
    expect(chunks).toEqual(['汉', 'fresh'])
    expect(operations).toEqual(['write', 'reset', 'write'])
    callbacks.shift()!()
    await fresh
    await queue.clear()
    expect(operations.at(-1)).toBe('clear')
  })

  it('does not clear partial unsafe state on display clear; reset restores a new parser; admits at most 64KiB chunks and bounded pending data/jobs', async () => {
    const { queue, chunks, callbacks } = writer()
    await queue.write(`${e}]52;secret`)
    await queue.clear()
    await queue.write('hidden')
    expect(chunks).toEqual([])
    await queue.reset()
    const fresh = queue.write('fresh')
    callbacks.shift()!()
    await fresh
    await expect(queue.write('x'.repeat(65_537))).rejects.toThrow('64 KiB')
    const outstanding = Array.from({ length: 8 }, () => queue.write('x'.repeat(65_536)))
    const remaining = outstanding.map(p => p.catch(error => error))
    await expect(queue.write('overflow')).rejects.toThrow('queue is full')
    queue.dispose()
    expect((await Promise.all(remaining)).every(value => value instanceof Error)).toBe(true)
    await expect(queue.write('after close')).rejects.toThrow('disposed')
  })
})
