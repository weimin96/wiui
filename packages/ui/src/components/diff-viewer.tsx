import { Fragment, useMemo, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type DiffLine = {
  type: 'context' | 'add' | 'remove'
  oldLine?: number
  newLine?: number
  text: string
}

export type DiffViewerProps = ComponentPropsWithRef<'div'> & {
  before: string
  after: string
  fileName?: string
  showLineNumbers?: boolean
  /** Unified single-column diff (default) or side-by-side split diff. */
  view?: 'unified' | 'split'
  /** Highlight changed tokens inside paired remove/add lines (default true). */
  inlineDiff?: boolean
}

const OP_EQ = 0
const OP_DEL = 1
const OP_INS = 2

// Per-subproblem diagonal-step budget for exact Myers O(ND) bisect.
// Above this budget (only for massive rewrites with D in the thousands) we switch to
// deterministic patience/frequency anchor decomposition instead of truncating lines.
const MYERS_STEP_BUDGET = 4_000_000
const MAX_ANCHOR_DEPTH = 32

function suffixLength(a: string[], a0: number, a1: number, b: string[], b0: number, b1: number): number {
  let s = 0
  while (a1 - s - 1 >= a0 && b1 - s - 1 >= b0 && a[a1 - s - 1] === b[b1 - s - 1]) s++
  return s
}

/**
 * Myers linear-space divide-and-conquer (middle snake via forward/backward overlap).
 * Appends op codes (OP_EQ / OP_DEL / OP_INS) to `out`; returns false without valid output
 * if the diagonal-step budget is exhausted so the caller can discard `out` and split by anchors.
 */
function myersRange(
  a: string[],
  a0Init: number,
  a1: number,
  b: string[],
  b0Init: number,
  b1: number,
  budget: { steps: number },
  out: number[],
  depth: number,
): boolean {
  if (depth > 200) return false
  let a0 = a0Init
  let b0 = b0Init
  for (;;) {
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) {
      out.push(OP_EQ)
      a0++
      b0++
    }
    if (a0 === a1) {
      for (let j = b0; j < b1; j++) out.push(OP_INS)
      return true
    }
    if (b0 === b1) {
      for (let i = a0; i < a1; i++) out.push(OP_DEL)
      return true
    }
    const s = suffixLength(a, a0, a1, b, b0, b1)
    if (s > 0) {
      if (!myersRange(a, a0, a1 - s, b, b0, b1 - s, budget, out, depth + 1)) return false
      for (let t = 0; t < s; t++) out.push(OP_EQ)
      return true
    }

    const n = a1 - a0
    const m = b1 - b0
    const maxD = Math.ceil((n + m) / 2)
    const offset = maxD + 1
    const vf = new Int32Array(2 * maxD + 3).fill(-1)
    const vb = new Int32Array(2 * maxD + 3).fill(-1)
    vf[offset + 1] = 0
    vb[offset + 1] = 0
    const delta = n - m
    const oddDelta = (delta & 1) !== 0

    let splitX = -1
    let splitY = -1

    for (let d = 0; d <= maxD; d++) {
      for (let k = -d; k <= d; k += 2) {
        if (--budget.steps < 0) return false
        const kIdx = offset + k
        let x: number
        if (k === -d || (k !== d && vf[kIdx - 1]! < vf[kIdx + 1]!)) x = vf[kIdx + 1]!
        else x = vf[kIdx - 1]! + 1
        if (x < 0) x = 0
        let y = x - k
        while (x < n && y < m && y >= 0 && a[a0 + x] === b[b0 + y]) {
          x++
          y++
        }
        vf[kIdx] = x
        if (oddDelta) {
          const kB = delta - k
          if (Math.abs(kB) <= d - 1) {
            const xb = vb[offset + kB]!
            if (xb !== -1 && x >= n - xb) {
              splitX = x
              splitY = y
              break
            }
          }
        }
      }
      if (splitX !== -1) break

      for (let k = -d; k <= d; k += 2) {
        if (--budget.steps < 0) return false
        const kIdx = offset + k
        let x: number
        if (k === -d || (k !== d && vb[kIdx - 1]! < vb[kIdx + 1]!)) x = vb[kIdx + 1]!
        else x = vb[kIdx - 1]! + 1
        if (x < 0) x = 0
        let y = x - k
        while (x < n && y < m && y >= 0 && a[a1 - 1 - x] === b[b1 - 1 - y]) {
          x++
          y++
        }
        vb[kIdx] = x
        if (!oddDelta) {
          const kF = delta - k
          if (Math.abs(kF) <= d) {
            const xf = vf[offset + kF]!
            if (xf !== -1 && xf >= n - x) {
              splitX = n - x
              splitY = m - y
              break
            }
          }
        }
      }
      if (splitX !== -1) break
    }

    // Overlap at a corner is degenerate after prefix/suffix trimming; defer to anchor split.
    if (
      splitX === -1 ||
      (splitX === 0 && splitY === 0) ||
      (splitX === n && splitY === m)
    ) {
      return false
    }

    if (!myersRange(a, a0, a0 + splitX, b, b0, b0 + splitY, budget, out, depth + 1)) return false
    a0 += splitX
    b0 += splitY
  }
}

/** Longest increasing subsequence indices via patience sorting (O(K log K)). */
function lisIndices(seq: number[]): number[] {
  const len = seq.length
  if (len === 0) return []
  const tails: number[] = []
  const tailsIdx: number[] = []
  const prev = new Int32Array(len).fill(-1)
  for (let i = 0; i < len; i++) {
    const v = seq[i]!
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (tails[mid]! < v) lo = mid + 1
      else hi = mid
    }
    if (lo === tails.length) {
      tails.push(v)
      tailsIdx.push(i)
    } else {
      tails[lo] = v
      tailsIdx[lo] = i
    }
    prev[i] = lo > 0 ? tailsIdx[lo - 1]! : -1
  }
  const indices: number[] = []
  let cur = tailsIdx[tails.length - 1]!
  while (cur !== -1) {
    indices.push(cur)
    cur = prev[cur]!
  }
  indices.reverse()
  return indices
}

type AnchorPairs = { a: number[]; b: number[] }

function pairsFromIndices(indices: number[], aIdx: number[], bIdx: number[]): AnchorPairs {
  const a: number[] = []
  const b: number[] = []
  for (const k of indices) {
    a.push(aIdx[k]!)
    b.push(bIdx[k]!)
  }
  return { a, b }
}

/** Patience anchors: lines occurring exactly once in both ranges, chained by LIS. */
function uniqueAnchorPairs(a: string[], a0: number, a1: number, b: string[], b0: number, b1: number): AnchorPairs {
  const countA = new Map<string, number>()
  const posA = new Map<string, number>()
  for (let i = a0; i < a1; i++) {
    const line = a[i]!
    const c = (countA.get(line) ?? 0) + 1
    countA.set(line, c)
    if (c === 1) posA.set(line, i)
    else posA.delete(line)
  }
  const countB = new Map<string, number>()
  for (let j = b0; j < b1; j++) {
    const line = b[j]!
    countB.set(line, (countB.get(line) ?? 0) + 1)
  }
  const aIdx: number[] = []
  const bIdx: number[] = []
  const seqA: number[] = []
  for (let j = b0; j < b1; j++) {
    const line = b[j]!
    if (countB.get(line) === 1 && countA.get(line) === 1) {
      const ai = posA.get(line)!
      aIdx.push(ai)
      bIdx.push(j)
      seqA.push(ai)
    }
  }
  return pairsFromIndices(lisIndices(seqA), aIdx, bIdx)
}

/**
 * Histogram-style fallback for heavy repeated lines without unique anchors:
 * pair occurrences of the rarest common values in order, then enforce monotonicity via LIS.
 */
function frequencyAnchorPairs(
  a: string[],
  a0: number,
  a1: number,
  b: string[],
  b0: number,
  b1: number,
): { emptyIntersection: boolean; pairs: AnchorPairs } {
  const freqA = new Map<string, number>()
  for (let i = a0; i < a1; i++) {
    const v = a[i]!
    freqA.set(v, (freqA.get(v) ?? 0) + 1)
  }
  const freqB = new Map<string, number>()
  for (let j = b0; j < b1; j++) {
    const v = b[j]!
    freqB.set(v, (freqB.get(v) ?? 0) + 1)
  }
  const common: Array<{ v: string; score: number }> = []
  for (const [v, ca] of freqA) {
    const cb = freqB.get(v)
    if (cb !== undefined) common.push({ v, score: ca + cb })
  }
  if (common.length === 0) return { emptyIntersection: true, pairs: { a: [], b: [] } }
  common.sort((x, y) => x.score - y.score)
  const chosen = new Set<string>()
  for (let i = 0; i < Math.min(common.length, 16); i++) chosen.add(common[i]!.v)
  const posB = new Map<string, number[]>()
  for (let j = b0; j < b1; j++) {
    const v = b[j]!
    if (!chosen.has(v)) continue
    let arr = posB.get(v)
    if (!arr) {
      arr = []
      posB.set(v, arr)
    }
    arr.push(j)
  }
  const usedB = new Map<string, number>()
  const aIdx: number[] = []
  const bIdx: number[] = []
  const seqB: number[] = []
  for (let i = a0; i < a1; i++) {
    const v = a[i]!
    if (!chosen.has(v)) continue
    const k = usedB.get(v) ?? 0
    const arr = posB.get(v)!
    if (k < arr.length) {
      aIdx.push(i)
      bIdx.push(arr[k]!)
      seqB.push(arr[k]!)
      usedB.set(v, k + 1)
    }
  }
  return { emptyIntersection: false, pairs: pairsFromIndices(lisIndices(seqB), aIdx, bIdx) }
}

/**
 * Emits a complete diff script for a middle range. Every emitted script round-trips
 * from `before` to `after` exactly; budget exhaustion never leaves unclassified lines.
 */
function solveMiddle(
  a: string[],
  a0: number,
  a1: number,
  b: string[],
  b0: number,
  b1: number,
  out: number[],
  depth: number,
): void {
  if (a0 === a1) {
    for (let j = b0; j < b1; j++) out.push(OP_INS)
    return
  }
  if (b0 === b1) {
    for (let i = a0; i < a1; i++) out.push(OP_DEL)
    return
  }

  const midOps: number[] = []
  if (myersRange(a, a0, a1, b, b0, b1, { steps: MYERS_STEP_BUDGET }, midOps, 0)) {
    for (let i = 0; i < midOps.length; i++) out.push(midOps[i]!)
    return
  }

  if (depth >= MAX_ANCHOR_DEPTH) {
    for (let i = a0; i < a1; i++) out.push(OP_DEL)
    for (let j = b0; j < b1; j++) out.push(OP_INS)
    return
  }

  let anchors = uniqueAnchorPairs(a, a0, a1, b, b0, b1)
  if (anchors.a.length === 0) {
    const fb = frequencyAnchorPairs(a, a0, a1, b, b0, b1)
    if (fb.emptyIntersection) {
      // Disjoint line sets have LCS = 0, so full remove + add is exact minimal.
      for (let i = a0; i < a1; i++) out.push(OP_DEL)
      for (let j = b0; j < b1; j++) out.push(OP_INS)
      return
    }
    anchors = fb.pairs
  }

  if (anchors.a.length === 0) {
    for (let i = a0; i < a1; i++) out.push(OP_DEL)
    for (let j = b0; j < b1; j++) out.push(OP_INS)
    return
  }

  // Median anchor splits keep recursion depth O(log N); each gap excludes the anchor lines.
  const mid = anchors.a.length >>> 1
  const ax = anchors.a[mid]!
  const bx = anchors.b[mid]!
  solveMiddle(a, a0, ax, b, b0, bx, out, depth + 1)
  out.push(OP_EQ)
  solveMiddle(a, ax + 1, a1, b, bx + 1, b1, out, depth + 1)
}

/**
 * Line-level diff with zero external dependencies: common prefix/suffix trimming followed by
 * Myers O(ND) linear-space divide-and-conquer, with patience/frequency anchor decomposition
 * as a deterministic budget guard for huge rewrites. Named export for direct unit testing.
 */
export function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before === '' ? [] : before.split('\n')
  const b = after === '' ? [] : after.split('\n')
  const m = a.length
  const n = b.length
  const ops: number[] = []

  let prefix = 0
  while (prefix < m && prefix < n && a[prefix] === b[prefix]) {
    ops.push(OP_EQ)
    prefix++
  }
  let suffix = 0
  while (m - suffix - 1 >= prefix && n - suffix - 1 >= prefix && a[m - suffix - 1] === b[n - suffix - 1]) {
    suffix++
  }

  solveMiddle(a, prefix, m - suffix, b, prefix, n - suffix, ops, 0)
  for (let t = 0; t < suffix; t++) ops.push(OP_EQ)

  const result: DiffLine[] = []
  let i = 0
  let j = 0
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k]
    if (op === OP_EQ) {
      const text = a[i]!
      i++
      j++
      result.push({ type: 'context', oldLine: i, newLine: j, text })
    } else if (op === OP_DEL) {
      result.push({ type: 'remove', oldLine: i + 1, text: a[i]! })
      i++
    } else {
      result.push({ type: 'add', newLine: j + 1, text: b[j]! })
      j++
    }
  }
  return result
}

type DiffSegment = { text: string; changed: boolean }

function tokenizeLine(text: string): string[] {
  return text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]+/gu) ?? []
}

/**
 * Token-level diff for a paired remove/add line. Falls back to whole-line changes for very
 * long lines to keep the LCS table bounded.
 */
export function computeWordDiff(
  before: string,
  after: string,
): { before: DiffSegment[]; after: DiffSegment[] } {
  const a = tokenizeLine(before)
  const b = tokenizeLine(after)
  if (a.length === 0 || b.length === 0 || a.length * b.length > 90_000) {
    return {
      before: before ? [{ text: before, changed: true }] : [],
      after: after ? [{ text: after, changed: true }] : [],
    }
  }
  const dp: Uint32Array[] = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      dp[i]![j] =
        a[i] === b[j]
          ? dp[i + 1]![j + 1]! + 1
          : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
    }
  }
  const beforeSegs: DiffSegment[] = []
  const afterSegs: DiffSegment[] = []
  const push = (list: DiffSegment[], text: string, changed: boolean) => {
    if (!text) return
    const last = list[list.length - 1]
    if (last && last.changed === changed) last.text += text
    else list.push({ text, changed })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(beforeSegs, a[i]!, false)
      push(afterSegs, b[j]!, false)
      i += 1
      j += 1
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      push(beforeSegs, a[i]!, true)
      i += 1
    } else {
      push(afterSegs, b[j]!, true)
      j += 1
    }
  }
  while (i < a.length) {
    push(beforeSegs, a[i]!, true)
    i += 1
  }
  while (j < b.length) {
    push(afterSegs, b[j]!, true)
    j += 1
  }
  return { before: beforeSegs, after: afterSegs }
}

function buildInlineSegments(lines: DiffLine[]): Map<number, DiffSegment[]> {
  const segments = new Map<number, DiffSegment[]>()
  let i = 0
  while (i < lines.length) {
    if (lines[i]!.type === 'context') {
      i += 1
      continue
    }
    const removes: number[] = []
    const adds: number[] = []
    while (i < lines.length && lines[i]!.type !== 'context') {
      if (lines[i]!.type === 'remove') removes.push(i)
      else adds.push(i)
      i += 1
    }
    const pairs = Math.min(removes.length, adds.length)
    for (let k = 0; k < pairs; k += 1) {
      const diff = computeWordDiff(lines[removes[k]!]!.text, lines[adds[k]!]!.text)
      segments.set(removes[k]!, diff.before)
      segments.set(adds[k]!, diff.after)
    }
  }
  return segments
}

type SplitCell = { line: DiffLine; segments?: DiffSegment[] }
type SplitRow = { left?: SplitCell; right?: SplitCell }

function buildSplitRows(lines: DiffLine[], inlineDiff: boolean): SplitRow[] {
  const rows: SplitRow[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (line.type === 'context') {
      rows.push({ left: { line }, right: { line } })
      i += 1
      continue
    }
    const removes: DiffLine[] = []
    const adds: DiffLine[] = []
    while (i < lines.length && lines[i]!.type !== 'context') {
      if (lines[i]!.type === 'remove') removes.push(lines[i]!)
      else adds.push(lines[i]!)
      i += 1
    }
    const count = Math.max(removes.length, adds.length)
    for (let k = 0; k < count; k += 1) {
      const left = removes[k]
      const right = adds[k]
      let leftSegments: DiffSegment[] | undefined
      let rightSegments: DiffSegment[] | undefined
      if (inlineDiff && left && right) {
        const diff = computeWordDiff(left.text, right.text)
        leftSegments = diff.before
        rightSegments = diff.after
      }
      rows.push({
        ...(left ? { left: { line: left, segments: leftSegments } } : {}),
        ...(right ? { right: { line: right, segments: rightSegments } } : {}),
      })
    }
  }
  return rows
}

function renderCodeContent(line: DiffLine, segments?: DiffSegment[]): ReactNode {
  if (!segments || line.type === 'context') return line.text || ' '
  if (segments.length === 0) return ' '
  return segments.map((segment, index) =>
    segment.changed ? (
      <mark
        key={index}
        className={`wii-diff-word wii-diff-word-${line.type}`}
      >
        {segment.text}
      </mark>
    ) : (
      <Fragment key={index}>{segment.text}</Fragment>
    ),
  )
}

export function DiffViewer({
  before,
  after,
  fileName,
  showLineNumbers = true,
  view = 'unified',
  inlineDiff = true,
  className,
  ...props
}: DiffViewerProps) {
  const text = useText()
  const lines = useMemo(() => computeLineDiff(before, after), [before, after])
  const added = useMemo(() => lines.filter(l => l.type === 'add').length, [lines])
  const removed = useMemo(() => lines.filter(l => l.type === 'remove').length, [lines])
  const segments = useMemo(
    () => (inlineDiff ? buildInlineSegments(lines) : new Map<number, DiffSegment[]>()),
    [lines, inlineDiff],
  )
  const splitRows = useMemo(
    () => (view === 'split' ? buildSplitRows(lines, inlineDiff) : []),
    [lines, view, inlineDiff],
  )

  const renderLine = (line: DiffLine, index: number) => (
    <div key={index} className="wii-diff-line" data-diff={line.type}>
      {showLineNumbers && (
        <>
          <span className="wii-diff-ln" aria-hidden="true">{line.oldLine ?? ''}</span>
          <span className="wii-diff-ln" aria-hidden="true">{line.newLine ?? ''}</span>
        </>
      )}
      <span className="wii-diff-marker" aria-hidden="true">
        {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
      </span>
      <code className="wii-diff-code">{renderCodeContent(line, segments.get(index))}</code>
    </div>
  )

  return (
    <div
      {...props}
      data-wii-diff-viewer=""
      data-view={view}
      className={cn('wii-diff-viewer', className)}
    >
      <div className="wii-diff-header">
        <span className="wii-diff-filename">{fileName ?? text('diffDefaultTitle')}</span>
        <span className="wii-diff-stats" aria-label={text('diffStats', added, removed)}>
          <span className="wii-diff-stat-add">+{added}</span>
          <span className="wii-diff-stat-remove">-{removed}</span>
        </span>
      </div>
      <div
        className={cn('wii-diff-body', view === 'split' && 'wii-diff-body-split')}
        role="region"
        aria-label={fileName ? text('diffFileContent', fileName) : text('diffContent')}
        tabIndex={0}
      >
        {view === 'split'
          ? splitRows.map((row, index) => (
              <div key={index} className="wii-diff-split-row">
                {(['left', 'right'] as const).map(side => {
                  const cell = row[side]
                  const line = cell?.line
                  return (
                    <div
                      key={side}
                      className="wii-diff-split-cell"
                      data-side={side}
                      data-diff={line?.type ?? 'empty'}
                    >
                      {line ? (
                        <>
                          {showLineNumbers && (
                            <span className="wii-diff-ln" aria-hidden="true">
                              {side === 'left' ? (line.oldLine ?? '') : (line.newLine ?? '')}
                            </span>
                          )}
                          <span className="wii-diff-marker" aria-hidden="true">
                            {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                          </span>
                          <code className="wii-diff-code">
                            {renderCodeContent(line, cell?.segments)}
                          </code>
                        </>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ))
          : lines.map((line, index) => renderLine(line, index))}
      </div>
    </div>
  )
}
