import { Fragment, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type ReactNode, type RefObject, type UIEventHandler } from 'react'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { Button } from './button.js'

export type DiffLine = {
  type: 'context' | 'add' | 'remove'
  oldLine?: number | null
  newLine?: number | null
  text: string
}

export type DiffViewerPosition = {
  /** 当前显示页，从 0 开始。 */
  page: number
  /** 当前定位的变更区块索引，从 0 开始；null 表示仅浏览本页。 */
  changeIndex: number | null
}

export type DiffViewerProps = ComponentPropsWithRef<'div'> & ({
  /** 原始完整文本；组件计算行级差异。 */
  before: string
  after: string
  lines?: never
  lineEndings?: never
} | {
  /** 已计算的原文差异行，按调用方提供的顺序和行号展示，不重新计算或补全缺失内容。 */
  lines: readonly DiffLine[]
  before?: never
  after?: never
  /** included 表示每行保留原始换行符，stripped 表示换行符已被上游移除。默认 included。 */
  lineEndings?: 'included' | 'stripped'
}) & {
  fileName?: string
  /** 展示文件名与增删行统计标题区，默认 true；宿主可自行渲染。 */
  showHeader?: boolean
  showLineNumbers?: boolean
  /** Unified single-column diff (default) or side-by-side split diff. */
  view?: 'unified' | 'split'
  /** Highlight changed tokens inside paired remove/add lines (default true). */
  inlineDiff?: boolean
  /** 展示前后变更定位和上下文切换工具栏，默认关闭。 */
  navigation?: boolean
  /** 展示上下文过滤开关，默认 true；不影响受控过滤状态。 */
  showChangesToggle?: boolean
  /** 每页展示的行数（并排视图按对照行计）；开启导航时默认 200，传统用法不分页。 */
  pageSize?: number
  /** 受控的仅显示变更及附近上下文模式。 */
  changesOnly?: boolean
  /** 非受控模式的初始上下文显示设置。 */
  defaultChangesOnly?: boolean
  onChangesOnlyChange?: (value: boolean) => void
  /** 仅显示变更模式下保留的前后上下文行数，默认 3。 */
  contextLines?: number
  /** 受控的分页与变更定位；宿主可按文件及视图保留浏览位置。 */
  position?: DiffViewerPosition
  onPositionChange?: (position: DiffViewerPosition) => void
  /** 可选内容滚动区域引用，供宿主恢复已保存的滚动位置。 */
  viewportRef?: RefObject<HTMLDivElement | null>
  /** 内容滚动区域的可访问名称。 */
  viewportLabel?: string
  onViewportScroll?: UIEventHandler<HTMLDivElement>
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

type IndexedLine = { line: DiffLine; index: number }
type DiffCell = IndexedLine & { counterpart?: IndexedLine }
type DisplayRow = { left?: DiffCell; right?: DiffCell; change?: number }

/**
 * Align a block before hiding context or slicing pages. A positive line-number
 * gap also starts a new block: upstream diffs may already omit entire hunks.
 */
function buildDisplayRows(lines: readonly DiffLine[], split: boolean): DisplayRow[] {
  const rows: DisplayRow[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (line.type === 'context') {
      const cell = { line, index: i }
      rows.push({ left: cell, right: cell })
      i++
      continue
    }
    const start = i
    const removed: IndexedLine[] = []
    const added: IndexedLine[] = []
    let oldLine: number | undefined
    let newLine: number | undefined
    const starts = new Map<number, number>()
    let block = start
    let sparse = false
    while (i < lines.length) {
      const change = lines[i]!
      if (change.type === 'context') break
      if ((change.oldLine != null && oldLine !== undefined && change.oldLine !== oldLine + 1) ||
          (change.newLine != null && newLine !== undefined && change.newLine !== newLine + 1)) {
        block = i
        sparse = true
      }
      starts.set(i, block)
      const cells = change.type === 'remove' ? removed : added
      cells.push({ line: change, index: i++ })
      if (change.oldLine != null) oldLine = change.oldLine
      if (change.newLine != null) newLine = change.newLine
    }
    if (sparse) {
      // Sparse, context-free hunks do not identify which removed line belongs
      // with which added line. Display the original sequence without guessing.
      for (let index = start; index < i; index++) {
        const cell = { line: lines[index]!, index }
        rows.push(cell.line.type === 'remove'
          ? { left: cell, change: starts.get(index) }
          : { right: cell, change: starts.get(index) })
      }
      continue
    }
    const count = Math.max(removed.length, added.length)
    if (split) {
      for (let n = 0; n < count; n++) {
        const left = removed[n]
        const right = added[n]
        rows.push({
          left: left && { ...left, counterpart: right },
          right: right && { ...right, counterpart: left },
          change: start,
        })
      }
    } else {
      // Keep the upstream unified order even when add/remove lines interleave.
      let a = 0
      let r = 0
      for (let index = start; index < i; index++) {
        if (lines[index]!.type === 'remove') {
          const cell = removed[r]!
          rows.push({ left: { ...cell, counterpart: added[r++] }, change: start })
        } else {
          const cell = added[a]!
          rows.push({ right: { ...cell, counterpart: removed[a++] }, change: start })
        }
      }
    }
  }
  return rows
}

function filterContext(rows: DisplayRow[], context: number): DisplayRow[] {
  // Merge overlapping context ranges in linear time, even for large hunks.
  const visible: DisplayRow[] = []
  let end = 0
  for (let index = 0; index < rows.length; index++) {
    if (rows[index]!.change === undefined) continue
    const first = Math.max(end, index - context)
    const nextEnd = Math.min(rows.length, index + context + 1)
    for (let j = first; j < nextEnd; j++) visible.push(rows[j]!)
    end = nextEnd
  }
  return visible
}

function splitLineEnding(raw: string, included: boolean) {
  if (!included) return { content: raw, ending: undefined }
  if (raw.endsWith('\r\n')) return { content: raw.slice(0, -2), ending: 'crlf' as const }
  if (raw.endsWith('\n')) return { content: raw.slice(0, -1), ending: 'lf' as const }
  return { content: raw, ending: 'none' as const }
}

function renderCodeContent(type: DiffLine['type'], content: string, segments?: DiffSegment[]): ReactNode {
  if (!segments || type === 'context') return content || ' '
  if (segments.length === 0) return ' '
  return segments.map((segment, index) =>
    segment.changed ? (
      <mark key={index} className={`wii-diff-word wii-diff-word-${type}`}>{segment.text}</mark>
    ) : (
      <Fragment key={index}>{segment.text}</Fragment>
    ),
  )
}

type Position = {
  lines: readonly DiffLine[]
  fileName: string | undefined
  view: 'unified' | 'split'
  changesOnly: boolean
  context: number
  limit: number
  page: number
  change: number | null
}

export function DiffViewer({
  before,
  after,
  lines: precomputed,
  lineEndings = 'included',
  fileName,
  showHeader = true,
  showLineNumbers = true,
  view = 'unified',
  inlineDiff = true,
  navigation = false,
  showChangesToggle = true,
  pageSize,
  changesOnly,
  defaultChangesOnly = false,
  onChangesOnlyChange,
  contextLines = 3,
  position: controlledPosition,
  onPositionChange,
  viewportRef,
  viewportLabel,
  onViewportScroll,
  className,
  ...props
}: DiffViewerProps) {
  const text = useText()
  const lines = useMemo(() => precomputed !== undefined ? precomputed : computeLineDiff(before, after), [precomputed, before, after])
  const included = precomputed !== undefined && lineEndings === 'included'
  const { added, removed, digits } = useMemo(() => {
    let added = 0, removed = 0, maxLine = 0
    for (const line of lines) {
      if (line.type === 'add') added++
      else if (line.type === 'remove') removed++
      maxLine = Math.max(maxLine, line.oldLine ?? 0, line.newLine ?? 0)
    }
    return { added, removed, digits: String(maxLine).length }
  }, [lines])
  const [localChangesOnly, setLocalChangesOnly] = useState(defaultChangesOnly)
  const onlyChanges = changesOnly ?? localChangesOnly
  const context = Number.isFinite(contextLines) ? Math.max(0, Math.floor(contextLines)) : 3
  const allRows = useMemo(() => buildDisplayRows(lines, view === 'split'), [lines, view])
  const rows = useMemo(() => onlyChanges ? filterContext(allRows, context) : allRows, [allRows, onlyChanges, context])
  const changes = useMemo(() => {
    const boundaries: number[] = []
    let lastChange: number | undefined
    rows.forEach((row, index) => {
      if (row.change !== undefined && row.change !== lastChange) boundaries.push(index)
      lastChange = row.change
    })
    return boundaries
  }, [rows])
  const limit = pageSize !== undefined && Number.isFinite(pageSize) && pageSize >= 1
    ? Math.floor(pageSize) : navigation ? 200 : Math.max(1, rows.length)
  const pageCount = Math.max(1, Math.ceil(rows.length / limit))
  const scope = { lines, fileName, view, changesOnly: onlyChanges, context, limit }
  const [position, setPosition] = useState<Position | null>(null)
  const current = position && position.lines === lines && position.fileName === fileName &&
    position.view === view && position.changesOnly === onlyChanges && position.context === context &&
    position.limit === limit ? position : null
  if (position && !current) setPosition(null)
  const requestedPage = controlledPosition?.page ?? current?.page ?? 0
  const page = Number.isFinite(requestedPage) ? Math.max(0, Math.min(Math.floor(requestedPage), pageCount - 1)) : 0
  const pageStart = page * limit
  const requestedChange = controlledPosition ? controlledPosition.changeIndex : (current?.change ?? null)
  const candidate = requestedChange === null ? undefined : changes[requestedChange]
  const focusChange = candidate !== undefined && candidate >= pageStart && candidate < pageStart + limit ? requestedChange : null
  const target = focusChange === null ? undefined : changes[focusChange]
  const readOnlyPosition = controlledPosition !== undefined && !onPositionChange
  const visibleRows = rows.slice(pageStart, pageStart + limit)
  const nextChange = focusChange === null ? changes.findIndex(row => row >= pageStart) : focusChange + 1
  const previousChange = focusChange === null
    ? (nextChange === -1 ? changes.length : nextChange) - 1
    : focusChange - 1
  const localBody = useRef<HTMLDivElement>(null)
  const body = viewportRef ?? localBody
  const [repeatJump, setRepeatJump] = useState(0)

  function move(toPage: number, change: number | null = null) {
    if (controlledPosition === undefined) setPosition({ ...scope, page: toPage, change })
    onPositionChange?.({ page: toPage, changeIndex: change })
  }

  function jump(change: number) {
    const row = changes[change]
    if (row === undefined) return
    if (target === row) setRepeatJump(value => value + 1)
    move(Math.floor(row / limit), change)
  }

  useLayoutEffect(() => {
    const viewport = body.current
    if (!viewport) return
    const row = target === undefined ? null : viewport.querySelector(`[data-diff-row="${target}"]`)
    const header = viewport.querySelector('.wii-diff-columns')
    // Keep the outer page and focused toolbar controls stationary.
    viewport.scrollTop = row
      ? viewport.scrollTop + row.getBoundingClientRect().top - viewport.getBoundingClientRect().top - (header?.getBoundingClientRect().height ?? 0)
      : 0
  }, [body, page, rows, target, repeatJump])

  function renderCode(cell: DiffCell) {
    const { line, counterpart } = cell
    const { content, ending } = splitLineEnding(line.text, included)
    let segments: DiffSegment[] | undefined
    // Inline word diff is computed only for visible rows, on the supplied pair.
    if (inlineDiff && counterpart) {
      const other = splitLineEnding(counterpart.line.text, included).content
      segments = line.type === 'remove'
        ? computeWordDiff(content, other).before : computeWordDiff(other, content).after
    }
    return <code className="wii-diff-code" data-line-ending={ending}>
      {renderCodeContent(line.type, content, segments)}
      {(ending === 'crlf' || ending === 'none') && <span className="wii-diff-eol">
        {ending === 'crlf' ? ' ⟨CRLF⟩' : ` ⟨${text('diffNoNewline')}⟩`}
      </span>}
    </code>
  }

  function renderMarker(line: DiffLine) {
    return <span className="wii-diff-marker" aria-hidden="true">
      {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
    </span>
  }

  function lineLabel(line: DiffLine, side?: 'left' | 'right') {
    const labels = [text(line.type === 'add' ? 'diffAddedLine' : line.type === 'remove' ? 'diffRemovedLine' : 'diffContextLine')]
    if (showLineNumbers) {
      if (side !== 'right' && line.oldLine != null) labels.push(text('diffOldLine', line.oldLine))
      if (side !== 'left' && line.newLine != null) labels.push(text('diffNewLine', line.newLine))
    }
    return labels.join(' · ')
  }

  function renderNumber(value: number | null | undefined) {
    return <span className="wii-diff-ln" aria-hidden="true">{value ?? ''}</span>
  }

  return (
    <div {...props} data-wii-diff-viewer="" data-view={view} className={cn('wii-diff-viewer', className)}>
      {showHeader && <div className="wii-diff-header">
        <span className="wii-diff-filename">{fileName ?? text('diffDefaultTitle')}</span>
        <span className="wii-diff-stats" aria-label={text('diffStats', added, removed)}>
          <span className="wii-diff-stat-add">+{added}</span>
          <span className="wii-diff-stat-remove">-{removed}</span>
        </span>
      </div>}
      {navigation && <div className="wii-diff-tools" role="group" aria-label={text('diffNavigation')}>
        <Button size="sm" variant="ghost" onClick={() => jump(0)} disabled={readOnlyPosition || changes.length === 0}>
          {text('diffFirstChange')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => jump(previousChange)} disabled={readOnlyPosition || previousChange < 0}>
          {text('diffPreviousChange')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => jump(nextChange)} disabled={readOnlyPosition || nextChange < 0 || nextChange >= changes.length}>
          {text('diffNextChange')}
        </Button>
        <span className="wii-diff-position" role="status">
          {focusChange === null ? text('diffChangeCount', changes.length) : text('diffChangePosition', focusChange + 1, changes.length)}
        </span>
        {showChangesToggle && <Button size="sm" variant="ghost" pressed={onlyChanges} disabled={changesOnly !== undefined && !onChangesOnlyChange}
          onClick={() => {
            if (changesOnly === undefined) setLocalChangesOnly(!onlyChanges)
            onChangesOnlyChange?.(!onlyChanges)
          }}
          title={text('diffContextHint', context)}>{text('diffChangesOnly')}</Button>}
      </div>}
      <div ref={body} onScroll={onViewportScroll} style={{ '--wii-diff-gutter': `${digits}ch` } as CSSProperties}
        className={cn('wii-diff-body', view === 'split' && 'wii-diff-body-split')}
        data-navigable={navigation || pageSize !== undefined ? '' : undefined}
        role="region" aria-label={viewportLabel ?? (fileName ? text('diffFileContent', fileName) : text('diffContent'))} tabIndex={0}>
        {view === 'split' && <div className="wii-diff-columns">
          <span>{text('diffOldVersion')}</span><span>{text('diffNewVersion')}</span>
        </div>}
        {visibleRows.map((row, index) => {
          const absoluteIndex = pageStart + index
          const highlight = absoluteIndex === target ? '' : undefined
          if (view === 'split') return (
            <div key={absoluteIndex} className="wii-diff-split-row" data-diff-row={absoluteIndex} data-diff-highlight={highlight}>
              {(['left', 'right'] as const).map(side => {
                const cell = row[side]
                const line = cell?.line
                return <div key={side} className="wii-diff-split-cell" data-side={side} data-diff={line?.type ?? 'empty'}
                  role={line ? 'group' : undefined} aria-label={line ? lineLabel(line, side) : undefined}>
                  {cell && line && <>
                    {showLineNumbers && renderNumber(side === 'left' ? line.oldLine : line.newLine)}
                    {renderMarker(line)}
                    {renderCode(cell)}
                  </>}
                </div>
              })}
            </div>
          )
          const cell = (row.left ?? row.right)!
          return <div key={absoluteIndex} className="wii-diff-line" data-diff={cell.line.type} data-diff-row={absoluteIndex} data-diff-highlight={highlight}
            role="group" aria-label={lineLabel(cell.line)}>
            {showLineNumbers && <>
              {renderNumber(cell.line.oldLine)}
              {renderNumber(cell.line.newLine)}
            </>}
            {renderMarker(cell.line)}
            {renderCode(cell)}
          </div>
        })}
        {rows.length === 0 && (navigation || onlyChanges) && <div className="wii-diff-empty">
          {text(onlyChanges ? 'diffNoChanges' : 'diffNoLines')}
        </div>}
      </div>
      {pageCount > 1 && <div className="wii-diff-tools wii-diff-pagination" role="group" aria-label={text('diffPages')}>
        <Button size="sm" variant="ghost" disabled={readOnlyPosition || page === 0} onClick={() => move(page - 1)}>{text('previousPage')}</Button>
        <span className="wii-diff-position" role="status">{page + 1} / {pageCount}</span>
        <Button size="sm" variant="ghost" disabled={readOnlyPosition || page === pageCount - 1} onClick={() => move(page + 1)}>{text('nextPage')}</Button>
      </div>}
    </div>
  )
}
