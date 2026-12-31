type OpeningTagMatch = {
  tagName: string
  start: number
  end: number
  nameEnd: number
  attrs: Array<{ name: string | null; start: number; end: number }>
}

const IDENT_PROP_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/

function skipQuoted(source: string, start: number, quote: string): number {
  let i = start + 1
  while (i < source.length) {
    const ch = source[i]
    if (ch === '\\') {
      i += 2
      continue
    }
    if (ch === quote) return i + 1
    i++
  }
  return i
}

function skipBalancedBraces(source: string, start: number): number {
  // start points at '{'
  let depth = 0
  let i = start
  while (i < source.length) {
    const ch = source[i]!
    if (ch === "'" || ch === '"' || ch === '`') {
      i = skipQuoted(source, i, ch)
      continue
    }
    if (ch === '/' && source[i + 1] === '/') {
      const nl = source.indexOf('\n', i + 2)
      i = nl === -1 ? source.length : nl + 1
      continue
    }
    if (ch === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2)
      i = close === -1 ? source.length : close + 2
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return i + 1
    }
    i++
  }
  return i
}

function findOpeningTags(source: string, tagName: string): OpeningTagMatch[] {
  const matches: OpeningTagMatch[] = []
  let i = 0
  while (i < source.length) {
    const ch = source[i]!
    if (ch === "'" || ch === '"' || ch === '`') {
      i = skipQuoted(source, i, ch)
      continue
    }
    if (ch === '/' && source[i + 1] === '/') {
      const nl = source.indexOf('\n', i + 2)
      i = nl === -1 ? source.length : nl + 1
      continue
    }
    if (ch === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2)
      i = close === -1 ? source.length : close + 2
      continue
    }
    if (ch === '<' && source.startsWith(`<${tagName}`, i)) {
      const afterName = i + 1 + tagName.length
      const nextChar = source[afterName]
      if (nextChar !== undefined && /[\s/>]/.test(nextChar)) {
        let cursor = afterName
        let tagEnd = -1
        while (cursor < source.length) {
          const c = source[cursor]!
          if (c === "'" || c === '"') {
            cursor = skipQuoted(source, cursor, c)
            continue
          }
          if (c === '{') {
            cursor = skipBalancedBraces(source, cursor)
            continue
          }
          if (c === '>') {
            tagEnd = cursor + 1
            break
          }
          cursor++
        }
        if (tagEnd === -1) break

        const attrs: OpeningTagMatch['attrs'] = []
        let p = afterName
        const contentLimit = source[tagEnd - 2] === '/' ? tagEnd - 2 : tagEnd - 1
        while (p < contentLimit) {
          while (p < contentLimit && /\s/.test(source[p]!)) p++
          if (p >= contentLimit) break
          if (source[p] === '{') {
            const afterBrace = skipBalancedBraces(source, p)
            attrs.push({ name: null, start: p, end: afterBrace })
            p = afterBrace
            continue
          }
          const nameStart = p
          while (p < contentLimit && /[A-Za-z0-9_$:-]/.test(source[p]!)) p++
          if (p === nameStart) {
            p++
            continue
          }
          const attrName = source.slice(nameStart, p)
          while (p < contentLimit && /\s/.test(source[p]!)) p++
          if (source[p] === '=') {
            p++
            while (p < contentLimit && /\s/.test(source[p]!)) p++
            if (source[p] === '"' || source[p] === "'") {
              p = skipQuoted(source, p, source[p]!)
            } else if (source[p] === '{') {
              p = skipBalancedBraces(source, p)
            } else {
              while (p < contentLimit && !/[\s>]/.test(source[p]!)) p++
            }
          }
          attrs.push({ name: attrName, start: nameStart, end: p })
        }

        matches.push({ tagName, start: i, end: tagEnd, nameEnd: afterName, attrs })
        i = tagEnd
        continue
      }
    }
    i++
  }
  return matches
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/**
 * Recursively turns JSON-like debug values into a JSX expression. Returns null for
 * unsupported values (functions, symbols, DOM nodes, cycles, non-finite numbers) so
 * the caller can skip the override instead of showing misleading pseudo-code.
 */
function serializeExpression(value: unknown, depth = 0, seen = new WeakSet<object>()): string | null {
  if (value === null) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value !== 'object' || depth > 12) return null
  if (seen.has(value)) return null
  seen.add(value)
  try {
    if (Array.isArray(value)) {
      const items: string[] = []
      for (const item of value) {
        const serialized = serializeExpression(item, depth + 1, seen)
        if (serialized === null) return null
        items.push(serialized)
      }
      return `[${items.join(', ')}]`
    }
    if (!isPlainObject(value)) return null
    const entries: string[] = []
    for (const [key, item] of Object.entries(value)) {
      if (item === undefined) continue
      const serialized = serializeExpression(item, depth + 1, seen)
      if (serialized === null) return null
      entries.push(`${IDENT_PROP_RE.test(key) ? key : JSON.stringify(key)}: ${serialized}`)
    }
    return entries.length === 0 ? '{}' : `{ ${entries.join(', ')} }`
  } finally {
    seen.delete(value)
  }
}

export function serializePropAttribute(name: string, value: unknown): string | null {
  if (!IDENT_PROP_RE.test(name) || name === 'children' || name === 'ref' || name === 'key') return null
  if (typeof value === 'string') {
    if (/^[A-Za-z0-9_.:/-]+$/.test(value)) return `${name}="${value}"`
    return `${name}={${JSON.stringify(value)}}`
  }
  const serialized = serializeExpression(value)
  return serialized === null ? null : `${name}={${serialized}}`
}

/**
 * Applies live prop overrides to the primary JSX element in a demo's clean example code.
 * Only touches real JSX opening tags (never string literals or comments) and never
 * introduces preview wrapper helpers.
 */
export function applyPropOverridesToCode(
  source: string,
  overrides: Record<string, unknown>,
  tagCandidates: string[],
  instanceIndex: number | 'all' = 'all',
): string {
  const entries = Object.entries(overrides)
    .map(([key, value]) => serializePropAttribute(key, value))
    .filter((item): item is string => item !== null)
  if (entries.length === 0 || !source.trim()) return source

  for (const tagName of tagCandidates) {
    if (!tagName) continue
    const tags = findOpeningTags(source, tagName)
    // Representative snippets may abbreviate multiple preview instances to one tag;
    // fall back to that primary tag so code sync never silently drops an override.
    const targets =
      instanceIndex === 'all'
        ? tags
        : [tags[instanceIndex] ?? tags[0]!].filter(Boolean)
    if (targets.length === 0) continue

    let result = source
    // Patch from last match to first so earlier character offsets stay valid.
    for (const tag of [...targets].sort((a, b) => b.start - a.start)) {
      const propName = (attr: string): string => attr.split('=')[0]!.trim()
      const replaceMap = new Map<string, string>()
      for (const serialized of entries) {
        replaceMap.set(propName(serialized), serialized)
      }

      const replacedSpans: Array<{ start: number; end: number; text: string }> = []
      for (const attr of tag.attrs) {
        if (attr.name && replaceMap.has(attr.name)) {
          replacedSpans.push({
            start: attr.start,
            end: attr.end,
            text: replaceMap.get(attr.name)!,
          })
          replaceMap.delete(attr.name)
        }
      }

      let inner = source.slice(tag.nameEnd, tag.end)
      for (const span of replacedSpans.sort((a, b) => b.start - a.start)) {
        const relStart = span.start - tag.nameEnd
        const relEnd = span.end - tag.nameEnd
        inner = inner.slice(0, relStart) + span.text + inner.slice(relEnd)
      }

      if (replaceMap.size > 0) {
        const indentMatch = source.slice(tag.nameEnd, tag.end).match(/\n([ \t]+)/)
        const indent = indentMatch ? indentMatch[1]! : '  '
        const missing = Array.from(replaceMap.values())
        inner = `\n${indent}${missing.join(`\n${indent}`)}\n` + inner.trimStart()
      }

      result = result.slice(0, tag.nameEnd) + inner + result.slice(tag.end)
    }
    return result
  }

  return source
}
