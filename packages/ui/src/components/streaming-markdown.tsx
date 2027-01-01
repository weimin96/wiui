import { Fragment, memo, useMemo, type ComponentPropsWithRef, type ReactNode } from 'react'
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

const STABLE_PREFIX_CACHE_MAX = 64
const stablePrefixCache = new Map<string, MdBlock[]>()

/**
 * Splits markdown content at the last top-level blank-line boundary outside any fenced code block.
 * Completed leading blocks stay cached in O(1) by prefix while only the trailing streaming tail re-parses.
 */
function splitStableMarkdownPrefix(content: string): { stable: string; tail: string } {
  const len = content.length
  if (len === 0) return { stable: '', tail: '' }

  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  let lastSafeEnd = 0
  let lineStart = 0

  while (lineStart < len) {
    let lineEnd = content.indexOf('\n', lineStart)
    const hasNewline = lineEnd !== -1
    if (!hasNewline) lineEnd = len
    const rawLine = content.slice(lineStart, lineEnd)
    const trimmed = rawLine.trim()

    if (inFence) {
      const closeMatch = trimmed.match(/^(`{3,}|~{3,})$/)
      if (closeMatch && closeMatch[1] && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
        inFence = false
        fenceChar = ''
        fenceLen = 0
      }
    } else {
      const openMatch = trimmed.match(/^(`{3,}|~{3,})(.*)$/)
      if (openMatch && openMatch[1]) {
        inFence = true
        fenceChar = openMatch[1][0] ?? '`'
        fenceLen = openMatch[1].length
      } else if (trimmed === '' && hasNewline) {
        lastSafeEnd = lineEnd + 1
      }
    }

    if (!hasNewline) break
    lineStart = lineEnd + 1
  }

  if (lastSafeEnd <= 0 || lastSafeEnd >= len) {
    return { stable: '', tail: content }
  }
  return { stable: content.slice(0, lastSafeEnd), tail: content.slice(lastSafeEnd) }
}

function parseBlocksIncremental(content: string): MdBlock[] {
  const { stable, tail } = splitStableMarkdownPrefix(content)
  if (!stable) return parseBlocks(content)

  let stableBlocks = stablePrefixCache.get(stable)
  if (!stableBlocks) {
    stableBlocks = parseBlocks(stable)
    if (stablePrefixCache.size >= STABLE_PREFIX_CACHE_MAX) {
      const oldestKey = stablePrefixCache.keys().next().value
      if (oldestKey !== undefined) stablePrefixCache.delete(oldestKey)
    }
    stablePrefixCache.set(stable, stableBlocks)
  }

  const tailBlocks = tail ? parseBlocks(tail) : []
  if (tailBlocks.length === 0) return stableBlocks
  return [...stableBlocks, ...tailBlocks]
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
  const blocks = useMemo(() => parseBlocksIncremental(content), [content])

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
