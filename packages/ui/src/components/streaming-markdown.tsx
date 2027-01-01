import { Fragment, memo, useState, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'

export type StreamingMarkdownCodeBlock = {
  lang: string
  text: string
  /** False while a fenced block is still streaming and has no closing fence yet. */
  closed: boolean
}

export type StreamingMarkdownProps = ComponentPropsWithRef<'div'> & {
  content: string
  streaming?: boolean
  /** Custom renderer for fenced code blocks (syntax highlighting, copy button, etc.). */
  renderCodeBlock?: (block: StreamingMarkdownCodeBlock) => ReactNode
  /** Optional pluggable renderer override for any parsed Markdown block; return undefined to use the default renderer. */
  renderBlock?: (block: MdBlock, index: number) => ReactNode | undefined
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim().toLowerCase()
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  )
}

/**
 * Pure React inline markdown parser (zero dangerouslySetInnerHTML).
 * Handles inline code, bold, italic, strikethrough, images and safe links.
 */
function renderInline(text: string, depth = 0): ReactNode[] {
  if (depth > 4) return [text]
  const nodes: ReactNode[] = []
  const pattern =
    /(`[^`]+`|!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*]+)\*|_([^_]+)_)/g
  let lastIndex = 0
  let key = 0

  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      nodes.push(<Fragment key={key++}>{text.slice(lastIndex, idx)}</Fragment>)
    }
    const token = match[0]
    if (token.startsWith('`')) {
      nodes.push(<code key={key++} className="wii-md-inline-code">{token.slice(1, -1)}</code>)
    } else if (token.startsWith('![')) {
      const alt = match[2] ?? ''
      const src = match[3] ?? ''
      if (isSafeHref(src)) {
        nodes.push(
          <img key={key++} src={src} alt={alt} loading="lazy" className="wii-md-image" />,
        )
      } else {
        nodes.push(<Fragment key={key++}>{alt}</Fragment>)
      }
    } else if (token.startsWith('**') || token.startsWith('__')) {
      const inner = (match[6] ?? match[7] ?? '').trim()
      nodes.push(<strong key={key++}>{renderInline(inner, depth + 1)}</strong>)
    } else if (token.startsWith('~~')) {
      nodes.push(<del key={key++}>{renderInline(match[8] ?? '', depth + 1)}</del>)
    } else if (token.startsWith('*') || token.startsWith('_')) {
      nodes.push(<em key={key++}>{renderInline((match[9] ?? match[10] ?? '').trim(), depth + 1)}</em>)
    } else if (token.startsWith('[')) {
      const label = match[4] ?? ''
      const href = match[5] ?? ''
      if (isSafeHref(href)) {
        nodes.push(
          <a key={key++} href={href} target="_blank" rel="noopener noreferrer" className="wii-md-link">
            {renderInline(label, depth + 1)}
          </a>,
        )
      } else {
        nodes.push(<Fragment key={key++}>{renderInline(label, depth + 1)}</Fragment>)
      }
    }
    lastIndex = idx + token.length
  }

  if (lastIndex < text.length) {
    nodes.push(<Fragment key={key}>{text.slice(lastIndex)}</Fragment>)
  }
  return nodes
}

function renderInlineLines(text: string): ReactNode[] {
  const lines = text.split('\n')
  const nodes: ReactNode[] = []
  lines.forEach((line, index) => {
    if (index > 0) nodes.push(<br key={`br-${index}`} />)
    nodes.push(<Fragment key={`line-${index}`}>{renderInline(line)}</Fragment>)
  })
  return nodes
}

export type MarkdownListItem = {
  text: string
  checked?: boolean
  children: MarkdownListBlock[]
}

export type MarkdownListBlock = {
  type: 'list'
  ordered: boolean
  start: number
  items: MarkdownListItem[]
}

type MdTableAlignment = 'left' | 'center' | 'right' | null

export type MarkdownTableBlock = {
  type: 'table'
  headers: string[]
  alignments: MdTableAlignment[]
  rows: string[][]
}

export type MdBlock =
  | { type: 'code'; lang: string; text: string; closed: boolean }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; text: string }
  | { type: 'quote'; text: string }
  | MarkdownListBlock
  | MarkdownTableBlock
  | { type: 'hr' }
  | { type: 'paragraph'; text: string }

const LIST_MARKER = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/

function isTableStart(lines: string[], index: number): boolean {
  const header = lines[index]
  const separator = lines[index + 1]
  if (!header || !separator) return false
  if (!header.includes('|')) return false
  return TABLE_SEPARATOR.test(separator) && separator.includes('-')
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1)
  const cells: string[] = []
  let current = ''
  let escaped = false
  for (const char of trimmed) {
    if (escaped) {
      current += char
      escaped = false
    } else if (char === '\\') {
      escaped = true
    } else if (char === '|') {
      cells.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current.trim())
  return cells
}

function parseAlignments(separator: string): MdTableAlignment[] {
  return splitTableRow(separator).map(cell => {
    const left = cell.startsWith(':')
    const right = cell.endsWith(':')
    if (left && right) return 'center'
    if (right) return 'right'
    if (left) return 'left'
    return null
  })
}

function parseListBlock(
  lines: string[],
  startIndex: number,
  indent: number,
  ordered: boolean,
): { block: MarkdownListBlock; nextIndex: number } {
  const items: MarkdownListItem[] = []
  let i = startIndex
  let start = 1
  let first = true

  while (i < lines.length) {
    const match = LIST_MARKER.exec(lines[i]!)
    if (!match) break
    const lineIndent = match[1]!.length
    if (lineIndent !== indent) break
    const marker = match[2]!
    const markerOrdered = /\d/.test(marker)
    if (markerOrdered !== ordered) break
    if (first && ordered) {
      const parsed = Number.parseInt(marker, 10)
      start = Number.isFinite(parsed) ? parsed : 1
      first = false
    }
    let text = match[3]!
    let checked: boolean | undefined
    const task = /^\[([ xX])\]\s+(.*)$/.exec(text)
    if (task) {
      checked = task[1]!.toLowerCase() === 'x'
      text = task[2]!
    }
    i += 1
    const children: MarkdownListBlock[] = []
    while (i < lines.length) {
      const nextLine = lines[i]!
      const nextMatch = LIST_MARKER.exec(nextLine)
      if (nextMatch && nextMatch[1]!.length > indent) {
        const childOrdered = /\d/.test(nextMatch[2]!)
        const parsed = parseListBlock(lines, i, nextMatch[1]!.length, childOrdered)
        children.push(parsed.block)
        i = parsed.nextIndex
        continue
      }
      if (nextMatch) break
      if (nextLine.trim() === '') {
        let lookahead = i + 1
        while (lookahead < lines.length && lines[lookahead]!.trim() === '') lookahead += 1
        const after = lines[lookahead] ? LIST_MARKER.exec(lines[lookahead]!) : null
        if (after && after[1]!.length > indent) {
          i += 1
          continue
        }
        break
      }
      if (/^\s+/.test(nextLine) && !nextLine.trim().startsWith('```')) {
        text += ' ' + nextLine.trim()
        i += 1
        continue
      }
      break
    }
    items.push({ text, checked, children })
  }

  return { block: { type: 'list', ordered, start, items }, nextIndex: i }
}

function parseBlocks(markdown: string): MdBlock[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const blocks: MdBlock[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]!
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim()
      const codeLines: string[] = []
      i++
      let closed = false
      while (i < lines.length) {
        if (lines[i]!.trim().startsWith('```')) {
          closed = true
          i++
          break
        }
        codeLines.push(lines[i]!)
        i++
      }
      blocks.push({ type: 'code', lang, text: codeLines.join('\n'), closed })
      continue
    }

    const headingMatch = /^(#{1,6})\s+(.+?)\s*#*$/.exec(trimmed)
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1]!.length as 1 | 2 | 3 | 4 | 5 | 6,
        text: headingMatch[2]!,
      })
      i++
      continue
    }

    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed.replace(/\s+/g, ''))) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    if (isTableStart(lines, i)) {
      const headers = splitTableRow(lines[i]!)
      const alignments = parseAlignments(lines[i + 1]!)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i]!.trim() !== '' && lines[i]!.includes('|')) {
        const cells = splitTableRow(lines[i]!)
        const normalized = headers.map((_, cellIndex) => cells[cellIndex] ?? '')
        rows.push(normalized)
        i++
      }
      blocks.push({ type: 'table', headers, alignments, rows })
      continue
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i]!)) {
        quoteLines.push(lines[i]!.trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push({ type: 'quote', text: quoteLines.join('\n') })
      continue
    }

    const listMatch = LIST_MARKER.exec(line)
    if (listMatch) {
      const ordered = /\d/.test(listMatch[2]!)
      const parsed = parseListBlock(lines, i, listMatch[1]!.length, ordered)
      blocks.push(parsed.block)
      i = parsed.nextIndex
      continue
    }

    const paraLines: string[] = [line]
    i++
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      !lines[i]!.trim().startsWith('```') &&
      !/^#{1,6}\s+/.test(lines[i]!.trim()) &&
      !/^\s*>\s?/.test(lines[i]!.trim()) &&
      !LIST_MARKER.test(lines[i]!) &&
      !/^(?:-{3,}|\*{3,}|_{3,})$/.test(lines[i]!.trim().replace(/\s+/g, '')) &&
      !isTableStart(lines, i)
    ) {
      paraLines.push(lines[i]!)
      i++
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') })
  }

  return blocks
}

function renderList(block: MarkdownListBlock, key: number): ReactNode {
  const Tag = block.ordered ? 'ol' : 'ul'
  return (
    <Tag
      key={key}
      className="wii-md-list"
      start={block.ordered && block.start !== 1 ? block.start : undefined}
    >
      {block.items.map((item, index) => (
        <li key={index} className={item.checked !== undefined ? 'wii-md-task-item' : undefined}>
          {item.checked !== undefined ? (
            <label className="wii-md-task">
              <input type="checkbox" checked={item.checked} disabled readOnly />
              <span>{renderInline(item.text)}</span>
            </label>
          ) : (
            renderInline(item.text)
          )}
          {item.children.map((child, childIndex) => renderList(child, childIndex))}
        </li>
      ))}
    </Tag>
  )
}

export type MarkdownFenceState = {
  char: '`' | '~'
  len: number
}

export type MarkdownStreamState = {
  /** Full content string represented by this parser state. */
  content: string
  /** Character offset up to which completed top-level blocks have been committed. */
  committedOffset: number
  /** Character offset up to which complete-line boundary scanning has progressed. */
  scannedOffset: number
  /** Active fenced code block state at `scannedOffset`, if any. */
  fence: MarkdownFenceState | null
  /** Immutable array of completed top-level blocks for `content.slice(0, committedOffset)`. */
  completedBlocks: MdBlock[]
  /** Parsed blocks for the trailing uncommitted slice `content.slice(committedOffset)`. */
  tailBlocks: MdBlock[]
  /** Combined blocks array ready for rendering. */
  blocks: MdBlock[]
  /** Number of characters scanned during the most recent advance (O(delta) on append). */
  lastScannedChars: number
}

/**
 * Advances a per-instance incremental Markdown parser state.
 * - On append (`nextContent.startsWith(prev.content)`), scans ONLY newly arrived complete lines
 *   starting from `prev.scannedOffset` (O(delta)), commits any newly finished top-level blocks
 *   once, and re-parses only the trailing uncommitted block.
 * - On non-append replacement/regeneration, cleanly resets and parses from offset 0.
 */
export function advanceMarkdownStreamState(
  prev: MarkdownStreamState | null,
  nextContent: string,
): MarkdownStreamState {
  if (prev && prev.content === nextContent) {
    return prev
  }

  const isAppend =
    prev !== null &&
    nextContent.length >= prev.content.length &&
    nextContent.startsWith(prev.content)

  let committedOffset = isAppend ? prev.committedOffset : 0
  let scannedOffset = isAppend ? prev.scannedOffset : 0
  let fence: MarkdownFenceState | null = isAppend ? prev.fence : null
  let completedBlocks = isAppend ? prev.completedBlocks : []

  const len = nextContent.length
  const scanStart = scannedOffset
  let lastSafeEnd = committedOffset
  let lineStart = scannedOffset

  while (lineStart < len) {
    const lineEnd = nextContent.indexOf('\n', lineStart)
    if (lineEnd === -1) {
      // Stop before an incomplete trailing line so the next append resumes right here.
      break
    }
    const rawLine = nextContent.slice(lineStart, lineEnd)
    const trimmed = rawLine.trim()

    if (fence) {
      const closeMatch = trimmed.match(/^(`{3,}|~{3,})$/)
      if (
        closeMatch &&
        closeMatch[1] &&
        closeMatch[1][0] === fence.char &&
        closeMatch[1].length >= fence.len
      ) {
        fence = null
      }
    } else {
      const openMatch = trimmed.match(/^(`{3,}|~{3,})(.*)$/)
      if (openMatch && openMatch[1]) {
        fence = {
          char: (openMatch[1][0] as '`' | '~') ?? '`',
          len: openMatch[1].length,
        }
      } else if (trimmed === '') {
        lastSafeEnd = lineEnd + 1
      }
    }

    lineStart = lineEnd + 1
    scannedOffset = lineStart
  }

  const lastScannedChars = scannedOffset - scanStart

  if (lastSafeEnd > committedOffset) {
    const newlyCommittedSlice = nextContent.slice(committedOffset, lastSafeEnd)
    const newlyCommittedBlocks = parseBlocks(newlyCommittedSlice)
    if (newlyCommittedBlocks.length > 0) {
      completedBlocks =
        completedBlocks.length === 0
          ? newlyCommittedBlocks
          : [...completedBlocks, ...newlyCommittedBlocks]
    }
    committedOffset = lastSafeEnd
  }

  const tailText = committedOffset < len ? nextContent.slice(committedOffset) : ''
  const tailBlocks = tailText ? parseBlocks(tailText) : []
  const blocks =
    tailBlocks.length === 0
      ? completedBlocks
      : completedBlocks.length === 0
        ? tailBlocks
        : [...completedBlocks, ...tailBlocks]

  return {
    content: nextContent,
    committedOffset,
    scannedOffset,
    fence,
    completedBlocks,
    tailBlocks,
    blocks,
    lastScannedChars,
  }
}

const MarkdownBlockView = memo(function MarkdownBlockView({
  block,
  index,
  renderCodeBlock,
}: {
  block: MdBlock
  index: number
  renderCodeBlock?: (block: StreamingMarkdownCodeBlock) => ReactNode
}) {
  if (block.type === 'code') {
    if (renderCodeBlock) {
      return <>{renderCodeBlock({ lang: block.lang, text: block.text, closed: block.closed })}</>
    }
    return (
      <pre
        className="wii-md-code-block"
        data-lang={block.lang || undefined}
        data-streaming={!block.closed ? '' : undefined}
      >
        {block.lang && <span className="wii-md-code-lang">{block.lang}</span>}
        <code>{block.text}</code>
      </pre>
    )
  }
  if (block.type === 'heading') {
    const Tag =
      block.level === 1 ? 'h3' : block.level === 2 ? 'h4' : block.level === 3 ? 'h5' : 'h6'
    return <Tag className="wii-md-heading">{renderInline(block.text)}</Tag>
  }
  if (block.type === 'quote') {
    return <blockquote className="wii-md-quote">{renderInlineLines(block.text)}</blockquote>
  }
  if (block.type === 'list') {
    return renderList(block, index)
  }
  if (block.type === 'table') {
    return (
      <div className="wii-md-table-wrap">
        <table className="wii-md-table">
          <thead>
            <tr>
              {block.headers.map((header, cellIndex) => (
                <th
                  key={cellIndex}
                  style={block.alignments[cellIndex] ? { textAlign: block.alignments[cellIndex]! } : undefined}
                >
                  {renderInline(header)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    style={block.alignments[cellIndex] ? { textAlign: block.alignments[cellIndex]! } : undefined}
                  >
                    {renderInline(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  if (block.type === 'hr') {
    return <hr className="wii-md-hr" />
  }
  return <p className="wii-md-p">{renderInlineLines(block.text)}</p>
})

export function StreamingMarkdown({
  content,
  streaming = false,
  renderCodeBlock,
  renderBlock,
  className,
  ...props
}: StreamingMarkdownProps) {
  const [streamState, setStreamState] = useState<MarkdownStreamState>(() =>
    advanceMarkdownStreamState(null, content),
  )
  const currentState =
    streamState.content === content
      ? streamState
      : advanceMarkdownStreamState(streamState, content)
  if (currentState !== streamState) {
    setStreamState(currentState)
  }
  const blocks = currentState.blocks

  return (
    <div
      {...props}
      data-wii-streaming-markdown=""
      data-streaming={streaming ? '' : undefined}
      className={cn('wii-streaming-markdown', className)}
    >
      {blocks.map((block, idx) => {
        const custom = renderBlock?.(block, idx)
        if (custom !== undefined) {
          return <Fragment key={`${idx}-${block.type}`}>{custom}</Fragment>
        }
        return (
          <MarkdownBlockView
            key={`${idx}-${block.type}`}
            block={block}
            index={idx}
            renderCodeBlock={renderCodeBlock}
          />
        )
      })}
      {streaming && <span className="wii-md-cursor" aria-hidden="true" />}
    </div>
  )
}
