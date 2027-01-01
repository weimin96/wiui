import { useRef, useState } from 'react'
import { Terminal, type TerminalHandle, type TerminalSize } from '@weimin96/wiui/terminal'
import { Button } from '@weimin96/wiui'
import '@weimin96/wiui/styles/terminal.css'
import type { DemoRegistry } from './types.js'

function TerminalPreview() {
  const term = useRef<TerminalHandle | null>(null)
  const [events, setEvents] = useState<string[]>([])
  const [size, setSize] = useState<TerminalSize | null>(null)
  const [readOnly, setReadOnly] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [light, setLight] = useState(false)
  const [bracketed, setBracketed] = useState(false)
  const [rejected, setRejected] = useState('')
  const safeWrite = (data: string) => { void term.current?.write(data).catch(() => undefined) }
  const input = (data: string) => {
    setEvents(previous => [...previous.slice(-63), data])
    // Local demonstration echo only, no shell or command execution.
    if (data === '\r') safeWrite('\r\n$ ')
    else if (data === '\x7f') safeWrite('\b \b')
    else {
      const value = data.startsWith('\x1b[200~') && data.endsWith('\x1b[201~') ? data.slice(6, -6) : data
      if ([...value].every(char => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127)) safeWrite(value)
    }
  }
  return <div style={{ display: 'grid', gap: 12, width: '100%', minWidth: 0 }}>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button size="sm" onClick={() => safeWrite('\r\n\x1b[32m绿色\x1b[0m ANSI / 中文\r\n$ ')}>输出 ANSI</Button>
      <Button size="sm" onClick={() => { void term.current?.write('\r\n\x1b]52;c;QUJD\x07\x1b]0;forbidden\x07\x1b]8;;https://example.invalid\x1b\\\x1b[6n\x1b[c\x1b[?1004h\x1b[?1000h\x1bP$qm\x1b\\safe tail\r\n$ ').catch(() => undefined) }}>安全边界</Button>
      <Button size="sm" onClick={() => { void term.current?.reset().then(() => safeWrite('$ ')).catch(() => undefined) }}>重置终端</Button>
      <Button size="sm" onClick={() => safeWrite('\r\n' + Array.from({ length: 200 }, (_, i) => `history ${i}`).join('\r\n') + '\r\n$ ')}>输出历史</Button>
      <Button size="sm" pressed={bracketed} onClick={() => { setRejected(''); void term.current?.write('\x1b[?2004h').then(() => setBracketed(true)).catch(() => undefined) }}>启用括号粘贴</Button>
      <Button size="sm" onClick={() => setLight(v => !v)}>切换主题</Button>
      <Button size="sm" onClick={() => setNarrow(v => !v)}>调整尺寸</Button>
      <Button size="sm" pressed={readOnly} onClick={() => setReadOnly(v => !v)}>只读</Button>
      <Button size="sm" pressed={disabled} onClick={() => setDisabled(v => !v)}>禁用</Button>
      <Button size="sm" onClick={() => { term.current?.selectAll(); term.current?.focus() }}>选择输出</Button>
    </div>
    <div style={{ width: narrow ? '66%' : '100%', height: narrow ? 230 : 340, minWidth: 0 }}>
      <Terminal ref={term} aria-label="交互终端" theme={light ? 'light' : 'dark'} readOnly={readOnly} disabled={disabled} scrollback={64}
        onReady={handle => { void handle.write('\x1b[36m本地终端演示（不执行命令）\x1b[0m\r\n$ ').catch(() => undefined) }}
        onResize={setSize} onData={input} onInputRejected={setRejected} />
    </div>
    <output data-testid="terminal-size">{size ? `${size.cols} × ${size.rows}` : '等待尺寸'}</output>
    <output data-testid="terminal-rejected">{rejected}</output>
    <output data-testid="terminal-input" style={{ overflowWrap: 'anywhere', fontSize: 11 }}>{JSON.stringify(events)}</output>
  </div>
}

const code = `import { useRef } from 'react'
import { Terminal, type TerminalHandle } from '@weimin96/wiui/terminal'
import '@weimin96/wiui/styles/terminal.css'

export function TerminalExample() {
  const terminal = useRef<TerminalHandle>(null)
  // 本地示例只回显输入。实际应用将 onData/onResize 转发给已授权的 PTY，
  // 将 PTY 输出通过 write 并等待其完成回执。
  return <div style={{ width: '100%', height: 320 }}>
    <Terminal ref={terminal} aria-label="交互终端"
      onReady={handle => { void handle.write('Local display demo (no execution)\\r\\n$ ').catch(() => undefined) }}
      onData={data => { void terminal.current?.write(data === '\\r' ? '\\r\\n$ ' : data).catch(() => undefined) }}
    />
  </div>
}`

export const terminalDemos: DemoRegistry = {
  Terminal: {
    summary: '可选独立终端入口：真实本地键盘、受控流式输出、尺寸适配与安全剪贴板。演示仅回显，不执行命令。',
    render: () => <TerminalPreview />,
    code: () => code,
  },
}
