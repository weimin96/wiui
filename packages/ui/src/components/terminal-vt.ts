/**
 * Streaming, fail-closed VT display filter for untrusted PTY output.
 * It admits only display-affecting sequences; no terminal replies, clipboard,
 * title, hyperlink, window, focus, mouse, or other host-side effects. Partial
 * control sequences survive chunk boundaries without unbounded buffering.
 */
const ESC = '\x1b'
const MAX_SEQUENCE = 128
const DISPLAY_C0 = new Set(['\b', '\t', '\n', '\v', '\f', '\r', '\x0e', '\x0f'])
const DISPLAY_ESC = new Set(['7', '8', 'D', 'E', 'H', 'M', '=', '>', 'c'])
// Cursor movement, scrolling, erasure, insertion/deletion, margins and save/restore.
const DISPLAY_CSI = new Set(['@', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'P', 'S', 'T', 'X', 'Z', '`', 'a', 'b', 'd', 'e', 'f', 'g', 'r', 's', 'u'])
const DISPLAY_MODES = new Set([4, 20]) // Insert / newline modes.
const DISPLAY_PRIVATE_MODES = new Set([1, 5, 6, 7, 25, 47, 1047, 1048, 1049, 2004])
const CHARSET_PREFIX = new Set(['(', ')', '*', '+'])
const CHARSET_FINAL = new Set(['0', 'A', 'B'])
const C1_STRING = new Set(['\u0090', '\u0098', '\u009d', '\u009e', '\u009f'])
const ESC_STRING = new Set([']', 'P', 'X', '^', '_'])
const isBidiControl = (c: string) => /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u206f]/u.test(c)
const isCancel = (c: string) => c === '\x18' || c === '\x1a'
const isFinal = (c: string) => c >= '@' && c <= '~'
const numeric = /^[0-9;]*$/
const numericSgr = /^[0-9;:]*$/

function validNumbers(params: string, sgr = false) {
  if (!(sgr ? numericSgr : numeric).test(params)) return false
  const parts = params.split(sgr ? /[;:]/ : ';')
  return parts.length <= 32 && parts.every(p => p === '' || (p.length <= 5 && Number(p) <= 10000))
}

function displaySequence(params: string, final: string): boolean {
  if (final === 'm') return validNumbers(params, true)
  if (final === 'h' || final === 'l') {
    const privateMode = params.startsWith('?')
    const body = privateMode ? params.slice(1) : params
    if (!body || !validNumbers(body)) return false
    const modes = privateMode ? DISPLAY_PRIVATE_MODES : DISPLAY_MODES
    return body.split(';').every(part => part !== '' && modes.has(Number(part)))
  }
  return DISPLAY_CSI.has(final) && validNumbers(params)
}

type State = 'text' | 'escape' | 'charset' | 'csi' | 'discard-csi' | 'discard-escape' | 'string' | 'string-escape'

export class TerminalDisplayFilter {
  private state: State = 'text'
  private sequence = ''
  private osc = false

  reset() {
    this.state = 'text'
    this.sequence = ''
    this.osc = false
  }

  private beginString(osc: boolean) {
    this.state = 'string'
    this.sequence = ''
    this.osc = osc
  }

  push(chunk: string): string {
    const output: string[] = []
    const append = (text: string) => output.push(text)
    for (const char of chunk) {
      const cp = char.codePointAt(0)!
      // Opaque strings are never interpreted recursively. A malicious missing
      // terminator suppresses later text until ST/reset, without retaining it.
      if (this.state === 'string' || this.state === 'string-escape') {
        if (char === '\u009c' || (this.osc && char === '\x07') || (this.state === 'string-escape' && char === '\\')) {
          this.reset()
        } else {
          this.state = char === ESC ? 'string-escape' : 'string'
        }
        continue
      }
      // C1 controls are not admitted, even if they represent a safe CSI. Strip
      // the whole corresponding sequence/string, keeping split payloads opaque.
      if (C1_STRING.has(char)) {
        this.beginString(char === '\u009d')
        continue
      }
      if (char === '\u009b') {
        this.state = 'discard-csi'
        this.sequence = ''
        continue
      }
      if (char === ESC) {
        this.state = 'escape'
        this.sequence = ''
        continue
      }
      if (this.state !== 'text' && isCancel(char)) {
        this.reset()
        continue
      }
      switch (this.state) {
        case 'text':
          if (DISPLAY_C0.has(char) || (cp >= 0x20 && !(cp >= 0x7f && cp <= 0x9f) && !isBidiControl(char))) append(char)
          break
        case 'escape':
          if (char === '[') {
            this.state = 'csi'
          } else if (ESC_STRING.has(char)) {
            this.beginString(char === ']')
          } else if (CHARSET_PREFIX.has(char)) {
            this.sequence = char
            this.state = 'charset'
          } else if (char >= ' ' && char <= '/') {
            // Unknown escape intermediates need their own final byte.
            this.state = 'discard-escape'
          } else {
            if (DISPLAY_ESC.has(char)) append(ESC + char)
            this.reset()
          }
          break
        case 'charset':
          if (CHARSET_FINAL.has(char)) append(ESC + this.sequence + char)
          this.reset()
          break
        case 'discard-escape':
          if (char >= '0' && char <= '~') this.reset()
          break
        case 'csi':
          if (isFinal(char)) {
            if (displaySequence(this.sequence, char)) append(ESC + '[' + this.sequence + char)
            this.reset()
          } else if (char >= ' ' && char <= '?' && this.sequence.length < MAX_SEQUENCE) {
            this.sequence += char
          } else {
            this.state = 'discard-csi'
            this.sequence = ''
          }
          break
        case 'discard-csi':
          if (isFinal(char)) this.reset()
          break
      }
    }
    return output.join('')
  }
}

/** Validate explicitly pasted text; never turn pasted multi-line/control data into shell events. */
export type TerminalInputRejected = 'unsafe-paste' | 'too-large'
export const TERMINAL_MAX_PASTE_BYTES = 8192
export function validateTerminalPaste(text: string, wrapperBytes = 0): TerminalInputRejected | null {
  if (text.length + wrapperBytes > TERMINAL_MAX_PASTE_BYTES || new TextEncoder().encode(text).length + wrapperBytes > TERMINAL_MAX_PASTE_BYTES) return 'too-large'
  for (const c of text) {
    const cp = c.codePointAt(0)!
    if (cp < 0x20 || (cp >= 0x7f && cp <= 0x9f) || isBidiControl(c)) return 'unsafe-paste'
  }
  return null
}
