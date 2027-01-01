import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type Ref } from 'react'
import type { ITheme, Terminal as Xterm } from '@xterm/xterm'
import type { FitAddon } from '@xterm/addon-fit'
import { cn } from './cn.js'
import { getFocusableElements } from './overlay-stack.js'
import { TerminalWriteQueue } from './terminal-queue.js'
import { validateTerminalPaste, type TerminalInputRejected } from './terminal-vt.js'

export type { TerminalInputRejected } from './terminal-vt.js'
export type TerminalSize = { cols: number; rows: number }
export type TerminalTheme = 'dark' | 'light' | 'system'
export type TerminalHandle = {
  /** Resolve after the safe display output has been parsed; await for backpressure. */
  write: (data: string | Uint8Array) => Promise<void>
  /** Ordered reset of terminal and streaming decoder/filter state. */
  reset: () => Promise<void>
  /** Ordered display/scrollback clear; does not reset parser state. */
  clear: () => Promise<void>
  focus: () => void
  fit: () => TerminalSize | null
  resize: (size: TerminalSize) => TerminalSize | null
  /** Null until an actual valid fit/resize. */
  getSize: () => TerminalSize | null
  getSelection: () => string
  selectAll: () => void
}

export type TerminalProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'ref' | 'onResize'> & {
  ref?: Ref<TerminalHandle>
  'aria-label': string
  theme?: TerminalTheme
  fontFamily?: string
  fontSize?: number
  scrollback?: number
  cursorStyle?: 'block' | 'underline' | 'bar'
  autoFit?: boolean
  readOnly?: boolean
  disabled?: boolean
  screenReaderMode?: boolean
  /** Actual local terminal input only. No local command execution is provided. */
  onData?: (data: string) => void
  onResize?: (size: TerminalSize) => void
  onReady?: (handle: TerminalHandle) => void
  onInputRejected?: (reason: TerminalInputRejected) => void
  onError?: (error: Error) => void
}

type Settings = {
  label: string; theme: TerminalTheme; fontFamily?: string; fontSize?: number; scrollback: number
  cursorStyle: 'block' | 'underline' | 'bar'; autoFit: boolean; readOnly: boolean; disabled: boolean; screenReaderMode: boolean
  onData?: TerminalProps['onData']; onResize?: TerminalProps['onResize']; onReady?: TerminalProps['onReady'];
  onInputRejected?: TerminalProps['onInputRejected']; onError?: TerminalProps['onError']
}
type Controller = {
  queue: TerminalWriteQueue
  fit: () => TerminalSize | null
  resize: (size: TerminalSize) => TerminalSize | null
  getSize: () => TerminalSize | null
  focus: () => void
  getSelection: () => string
  selectAll: () => void
  update: () => void
  dispose: () => void
}
const invalidReady = () => Promise.reject(new Error('Terminal is not ready'))
const clampInt = (value: number, fallback: number, min: number, max: number) => Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback
const blocked = (settings: Settings) => settings.disabled || settings.readOnly
const asError = (error: unknown) => error instanceof Error ? error : new Error(String(error))

const DARK: ITheme = {
  background: '#11151b', foreground: '#e7edf5', cursor: '#e7edf5', cursorAccent: '#11151b', selectionBackground: '#3b567c',
  black: '#19212c', red: '#ff8394', green: '#9fe5ad', yellow: '#f4d47e', blue: '#8fbaff', magenta: '#d5a6ff', cyan: '#77dbe9', white: '#e7edf5',
  brightBlack: '#8794a7', brightRed: '#ffa1b0', brightGreen: '#b9f3c1', brightYellow: '#ffe6a0', brightBlue: '#adcaff', brightMagenta: '#e5c7ff', brightCyan: '#a4eef4', brightWhite: '#ffffff',
}
const LIGHT: ITheme = {
  background: '#f8fafc', foreground: '#18202c', cursor: '#18202c', cursorAccent: '#f8fafc', selectionBackground: '#ceddf6',
  black: '#18202c', red: '#aa293e', green: '#176b45', yellow: '#81570b', blue: '#2855b0', magenta: '#7e3c9f', cyan: '#176b7b', white: '#f1f4f7',
  brightBlack: '#5d6879', brightRed: '#b93347', brightGreen: '#21784f', brightYellow: '#8b5f12', brightBlue: '#305fc1', brightMagenta: '#8950ab', brightCyan: '#217a89', brightWhite: '#ffffff',
}

/** Defensive fallback for automatic reply forms, independent of the display
 * allowlist. A real keyboard event may use a coincidentally identical key. */
function possibleHostReply(data: string) {
  return data.startsWith('\x1b') && /^(?:[\]P_^X]|\[(?:[?>=])?[0-9;:]*[\x20-\x2f]?[cRntyIO])/u.test(data.slice(1))
}

function createController(
  term: Xterm, fitAddon: FitAddon, root: HTMLDivElement, host: HTMLDivElement, current: () => Settings,
): Controller {
  const view = root.ownerDocument.defaultView!
  const scope = root.closest<HTMLElement>('[data-wii]')
  const queue = new TerminalWriteQueue(term)
  let disposed = false
  let size: TerminalSize | null = null
  let frame: number | null = null
  let lastTheme = ''
  let keyData: string | null = null
  const scheme = view.matchMedia?.('(prefers-color-scheme: dark)')
  const reduce = view.matchMedia?.('(prefers-reduced-motion: reduce)')
  const forced = view.matchMedia?.('(forced-colors: active)')

  const resize = (proposed: TerminalSize): TerminalSize | null => {
    if (disposed || !Number.isFinite(proposed.cols) || !Number.isFinite(proposed.rows) || proposed.cols < 1 || proposed.rows < 1) return null
    const next = { cols: clampInt(proposed.cols, 80, 1, 500), rows: clampInt(proposed.rows, 24, 1, 200) }
    if (term.cols !== next.cols || term.rows !== next.rows) term.resize(next.cols, next.rows)
    if (!size || size.cols !== next.cols || size.rows !== next.rows) {
      size = next
      current().onResize?.({ ...next })
    }
    return { ...next }
  }
  const fit = () => {
    if (disposed || host.getBoundingClientRect().width < 1 || host.getBoundingClientRect().height < 1) return null
    const proposed = fitAddon.proposeDimensions()
    return proposed ? resize(proposed) : null
  }
  const scheduleFit = () => {
    if (disposed || !current().autoFit || frame !== null) return
    frame = view.requestAnimationFrame(() => { frame = null; fit() })
  }
  const update = () => {
    if (disposed) return
    const options = current()
    const inherited = scope?.getAttribute('data-wii-theme')
    const dark = options.theme === 'dark' || (options.theme === 'system' && (inherited === 'dark' || (inherited !== 'light' && scheme?.matches)))
    root.setAttribute('data-terminal-theme', dark ? 'dark' : 'light')
    const css = view.getComputedStyle(root)
    const palette = dark ? DARK : LIGHT
    const background = css.backgroundColor !== 'rgba(0, 0, 0, 0)' ? css.backgroundColor : palette.background
    const nextTheme: ITheme = { ...palette, background, foreground: css.color || palette.foreground, cursorAccent: background }
    const nextThemeKey = JSON.stringify(nextTheme)
    if (lastTheme !== nextThemeKey) { lastTheme = nextThemeKey; term.options.theme = nextTheme }
    const nextFont = options.fontFamily || css.fontFamily || 'ui-monospace, monospace'
    const nextSize = clampInt(options.fontSize ?? Number.parseFloat(css.fontSize), 13, 10, 32)
    if (term.options.fontFamily !== nextFont) term.options.fontFamily = nextFont
    if (term.options.fontSize !== nextSize) term.options.fontSize = nextSize
    term.options.scrollback = clampInt(options.scrollback, 1000, 0, 10000)
    term.options.cursorStyle = options.cursorStyle
    term.options.disableStdin = blocked(options)
    term.options.cursorBlink = !blocked(options) && !reduce?.matches && !forced?.matches && scope?.getAttribute('data-wii-motion') !== 'reduced'
    term.options.screenReaderMode = options.screenReaderMode
    if (term.textarea) {
      term.textarea.setAttribute('aria-label', options.label)
      term.textarea.setAttribute('aria-keyshortcuts', 'Control+Shift+Tab')
      term.textarea.setAttribute('aria-readonly', String(blocked(options)))
      term.textarea.readOnly = blocked(options)
      term.textarea.tabIndex = options.disabled ? -1 : 0
      if (options.disabled && root.ownerDocument.activeElement === term.textarea) term.blur()
    }
    scheduleFit()
  }

  // Layered defense: the streaming filter excludes all these host-interacting
  // controls before reaching xterm, and explicit parser handlers ignore them
  // if an implementation mistake ever admits one. No web-links addon is used.
  const subscriptions = [
    ...[0, 1, 2, 4, 8, 10, 11, 12, 52].map(id => term.parser.registerOscHandler(id, () => true)),
    ...['c', 'n', 't'].flatMap(final => ['', '?', '>'].map(prefix => term.parser.registerCsiHandler({ final, ...(prefix ? { prefix } : {}) }, () => true))),
    term.parser.registerCsiHandler({ final: 'p', intermediates: '$' }, () => true),
    term.parser.registerCsiHandler({ final: 'p', prefix: '?', intermediates: '$' }, () => true),
    term.onKey(event => { keyData = event.key; queueMicrotask(() => { keyData = null }) }),
    term.onData(data => {
      const options = current()
      if (!blocked(options) && data && (!possibleHostReply(data) || keyData === data)) options.onData?.(data)
    }),
    term.onRender(() => { if (!size) scheduleFit() }),
  ]

  term.attachCustomKeyEventHandler(event => {
    if (event.key === 'Tab' && event.ctrlKey && event.shiftKey && !event.altKey) {
      if (event.type === 'keydown') {
        event.preventDefault()
        const previous = getFocusableElements(root.ownerDocument.body).filter(el => !root.contains(el) && Boolean(root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)).at(-1)
        if (previous) previous.focus()
        else term.blur()
      }
      return false
    }
    if (event.key.toLowerCase() === 'c' && (event.ctrlKey || event.metaKey) && !event.altKey && term.hasSelection()) return false
    return !blocked(current())
  })
  const reject = (reason: TerminalInputRejected) => current().onInputRejected?.(reason)
  const paste = (event: ClipboardEvent) => {
    event.preventDefault()
    event.stopImmediatePropagation()
    if (blocked(current())) return
    const text = event.clipboardData?.getData('text/plain') ?? ''
    if (!text) return
    const reason = validateTerminalPaste(text, term.modes.bracketedPasteMode ? 12 : 0)
    if (reason) reject(reason)
    else term.paste(text)
  }
  const preventDrop = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation() }
  const preventMiddlePaste = (event: MouseEvent) => { if (event.button === 1) preventDrop(event) }
  const guardInput = (event: Event) => {
    const input = event as InputEvent
    if (typeof input.inputType !== 'string') return
    // Paste/drop/yank must use the explicitly validated paste path. Browser
    // IME text remains native, but untrusted inline control text cannot sneak in.
    const rejectInline = () => {
      preventDrop(event)
      if (event.type === 'input' && term.textarea) term.textarea.value = ''
    }
    if (/^(insertFromPaste|insertFromDrop|insertFromYank)/.test(input.inputType)) rejectInline()
    else if (input.data && /^(insertText|insertCompositionText)$/.test(input.inputType)) {
      const reason = validateTerminalPaste(input.data)
      if (reason) { rejectInline(); if (!blocked(current())) reject(reason) }
    }
  }
  const guardComposition = (event: CompositionEvent) => {
    if (!event.data) return
    const reason = validateTerminalPaste(event.data)
    if (reason) {
      // Let xterm finalize its IME lifecycle, but remove the rejected text
      // before its compositionend handler reads the helper textarea.
      event.preventDefault()
      if (term.textarea) term.textarea.value = ''
      if (!blocked(current())) reject(reason)
    }
  }
  host.addEventListener('paste', paste, true)
  host.addEventListener('drop', preventDrop, true)
  host.addEventListener('dragover', preventDrop, true)
  host.addEventListener('mousedown', preventMiddlePaste, true)
  host.addEventListener('auxclick', preventMiddlePaste, true)
  host.addEventListener('beforeinput', guardInput, true)
  host.addEventListener('input', guardInput, true)
  host.addEventListener('compositionend', guardComposition, true)

  const observer = view.ResizeObserver ? new view.ResizeObserver(scheduleFit) : null
  observer?.observe(host)
  const themeObserver = view.MutationObserver && scope ? new view.MutationObserver(update) : null
  if (scope) themeObserver?.observe(scope, { attributes: true, attributeFilter: ['data-wii-theme', 'data-wii-motion', 'style', 'class'] })
  for (const media of [scheme, reduce, forced]) media?.addEventListener('change', update)
  view.addEventListener('resize', scheduleFit)
  root.ownerDocument.fonts?.addEventListener?.('loadingdone', scheduleFit)

  return {
    queue, resize, fit, getSize: () => size ? { ...size } : null,
    focus: () => { if (!disposed && !current().disabled) term.focus() },
    getSelection: () => disposed ? '' : term.getSelection(),
    selectAll: () => { if (!disposed) term.selectAll() },
    update,
    dispose: () => {
      if (disposed) return
      disposed = true
      if (frame !== null) view.cancelAnimationFrame(frame)
      observer?.disconnect()
      themeObserver?.disconnect()
      for (const media of [scheme, reduce, forced]) media?.removeEventListener('change', update)
      view.removeEventListener('resize', scheduleFit)
      root.ownerDocument.fonts?.removeEventListener?.('loadingdone', scheduleFit)
      host.removeEventListener('paste', paste, true)
      host.removeEventListener('drop', preventDrop, true)
      host.removeEventListener('dragover', preventDrop, true)
      host.removeEventListener('mousedown', preventMiddlePaste, true)
      host.removeEventListener('auxclick', preventMiddlePaste, true)
      host.removeEventListener('beforeinput', guardInput, true)
      host.removeEventListener('input', guardInput, true)
      host.removeEventListener('compositionend', guardComposition, true)
      subscriptions.forEach(subscription => subscription.dispose())
      queue.dispose()
      term.dispose()
    },
  }
}

/** Explicit optional terminal entry. xterm is loaded only on the client; no
 * shell, network, clipboard read outside paste, or remote execution is owned here. */
export function Terminal({ ref, 'aria-label': label, theme = 'dark', fontFamily, fontSize, scrollback = 1000,
  cursorStyle = 'block', autoFit = true, readOnly = false, disabled = false, screenReaderMode = false,
  onData, onResize, onReady, onInputRejected, onError, className, ...props }: TerminalProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const controller = useRef<Controller | null>(null)
  const settings = useRef<Settings>({ label, theme, fontFamily, fontSize, scrollback, cursorStyle, autoFit, readOnly, disabled, screenReaderMode, onData, onResize, onReady, onInputRejected, onError })
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  useLayoutEffect(() => {
    settings.current = { label, theme, fontFamily, fontSize, scrollback, cursorStyle, autoFit, readOnly, disabled, screenReaderMode, onData, onResize, onReady, onInputRejected, onError }
  })
  useLayoutEffect(() => { controller.current?.update() }, [label, theme, fontFamily, fontSize, scrollback, cursorStyle, autoFit, readOnly, disabled, screenReaderMode, props.style])
  const handle = useMemo<TerminalHandle>(() => ({
    write: data => controller.current?.queue.write(data) ?? invalidReady(),
    reset: () => controller.current?.queue.reset() ?? invalidReady(),
    clear: () => controller.current?.queue.clear() ?? invalidReady(),
    focus: () => controller.current?.focus(),
    fit: () => controller.current?.fit() ?? null,
    resize: size => controller.current?.resize(size) ?? null,
    getSize: () => controller.current?.getSize() ?? null,
    getSelection: () => controller.current?.getSelection() ?? '',
    selectAll: () => controller.current?.selectAll(),
  }), [])
  useImperativeHandle(ref, () => handle, [handle])
  useEffect(() => {
    let disposed = false
    const mount = async () => {
      let term: Xterm | null = null
      try {
        const [{ Terminal: XtermConstructor }, { FitAddon: FitConstructor }] = await Promise.all([import('@xterm/xterm'), import('@xterm/addon-fit')])
        if (disposed || !rootRef.current || !hostRef.current) return
        term = new XtermConstructor({
          cols: 80, rows: 24, scrollback: clampInt(settings.current.scrollback, 1000, 0, 10000), theme: DARK,
          allowProposedApi: false, allowTransparency: false, disableStdin: blocked(settings.current), cursorBlink: false,
          altClickMovesCursor: false, macOptionClickForcesSelection: true, rightClickSelectsWord: false, logLevel: 'off',
          minimumContrastRatio: 4.5, windowOptions: {}, linkHandler: { activate() {}, allowNonHttpProtocols: false },
        })
        const addon = new FitConstructor()
        term.loadAddon(addon)
        term.open(hostRef.current)
        controller.current = createController(term, addon, rootRef.current, hostRef.current, () => settings.current)
        controller.current.update()
        if (settings.current.autoFit) controller.current.fit()
        setState('ready')
        settings.current.onReady?.(handle)
      } catch (error) {
        controller.current?.dispose()
        if (!controller.current) term?.dispose()
        controller.current = null
        if (!disposed) { setState('error'); settings.current.onError?.(asError(error)) }
      }
    }
    void mount()
    return () => { disposed = true; controller.current?.dispose(); controller.current = null }
  }, [handle])
  return <div {...props} ref={rootRef} aria-label={label} role="region" aria-disabled={disabled || undefined}
    aria-busy={state === 'loading' || undefined} data-wii-terminal="" data-terminal-theme={theme === 'light' ? 'light' : 'dark'}
    data-terminal-state={state} data-readonly={readOnly ? '' : undefined} data-disabled={disabled ? '' : undefined}
    className={cn('wii-terminal', className)}>
    <div className="wii-terminal-host" ref={hostRef} />
  </div>
}
