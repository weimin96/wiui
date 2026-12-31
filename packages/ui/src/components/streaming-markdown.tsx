import { Fragment, useMemo, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'

export type StreamingMarkdownProps = ComponentPropsWithRef<'div'> & {
  content: string
  streaming?: boolean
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
 * Handles inline code, bold, italic, and safe links.
 */
function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[([^\]]+)\]\(([^)]+)\))/g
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
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith('[') && match[2] && match[3]) {
      const label = match[2]
      const href = match[3]
      if (isSafeHref(href)) {
        nodes.push(
          <a key={key++} href={href} target="_blank" rel="noopener noreferrer" className="wii-md-link">
            {label}
          </a>,
        )
      } else {
        nodes.push(<Fragment key={key++}>{label}</Fragment>)
      }
    }
    lastIndex = idx + token.length
  }

  if (lastIndex < text.length) {
    nodes.push(<Fragment key={key}>{text.slice(lastIndex)}</Fragment>)
  }
  return nodes
}

type MdBlock =
  | { type: 'code'; lang: string; text: string }
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'paragraph'; text: string }

function parseBlocks(markdown: string): MdBlock[] {
  const lines = markdown.split('\n')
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
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
        codeLines.push(lines[i]!)
        i++
      }
      if (i < lines.length) i++ // consume closing fence if present (tolerates incomplete streaming fences)
      blocks.push({ type: 'code', lang, text: codeLines.join('\n') })
      continue
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1]!.length as 1 | 2 | 3
      blocks.push({ type: 'heading', level, text: headingMatch[2]! })
      i++
      continue
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i]!.trim().startsWith('> ')) {
        quoteLines.push(lines[i]!.trim().slice(2))
        i++
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') })
      continue
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^[-*]\s+/, ''))
        i++
      }
      blocks.push({ type: 'list', items })
      continue
    }

    const paraLines: string[] = [line]
    i++
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      !lines[i]!.trim().startsWith('```') &&
      !/^#{1,3}\s+/.test(lines[i]!.trim()) &&
      !lines[i]!.trim().startsWith('> ') &&
      !/^[-*]\s+/.test(lines[i]!.trim())
    ) {
      paraLines.push(lines[i]!)
      i++
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') })
  }

  return blocks
}

export function StreamingMarkdown({
  content,
  streaming = false,
  className,
  ...props
}: StreamingMarkdownProps) {
  const blocks = useMemo(() => parseBlocks(content), [content])

  return (
    <div
      {...props}
      data-wii-streaming-markdown=""
      data-streaming={streaming ? '' : undefined}
      className={cn('wii-streaming-markdown', className)}
    >
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <pre key={idx} className="wii-md-code-block" data-lang={block.lang || undefined}>
              {block.lang && <span className="wii-md-code-lang">{block.lang}</span>}
              <code>{block.text}</code>
            </pre>
          )
        }
        if (block.type === 'heading') {
          const Tag = block.level === 1 ? 'h3' : block.level === 2 ? 'h4' : 'h5'
          return <Tag key={idx} className="wii-md-heading">{renderInline(block.text)}</Tag>
        }
        if (block.type === 'quote') {
          return <blockquote key={idx} className="wii-md-quote">{renderInline(block.text)}</blockquote>
        }
        if (block.type === 'list') {
          return (
            <ul key={idx} className="wii-md-list">
              {block.items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ul>
          )
        }
        return <p key={idx} className="wii-md-p">{renderInline(block.text)}</p>
      })}
      {streaming && <span className="wii-md-cursor" aria-hidden="true" />}
    </div>
  )
}
