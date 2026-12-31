export type AIRole = 'user' | 'assistant' | 'system'

export type AIToolStatus = 'pending' | 'running' | 'partial' | 'completed' | 'denied' | 'failed'

export type AICitation = {
  id: string
  title: string
  source: string
  excerpt?: string
}

export type AIToolCallRecord = {
  id: string
  name: string
  status: AIToolStatus
  summary?: string
  safeArgs?: Record<string, string>
  error?: string
  lastSeq?: number
}

export type AIApprovalRecord = {
  id: string
  target: string
  impact: string
  status: 'pending' | 'approved' | 'denied'
  lastSeq?: number
}

export type AIMessageChunk = {
  seq: number
  text: string
}

export type AIMessage = {
  id: string
  sessionId: string
  role: AIRole
  status: 'streaming' | 'stopped' | 'completed' | 'failed'
  lastSeq: number
  startSeq?: number
  terminalSeq?: number
  hasAuthoritativeFinalText?: boolean
  runId?: string
  /** Monotonic execution generation assigned by the host for authoritative ordering. */
  runGeneration?: number
  chunks: AIMessageChunk[]
  content: string
  citations: AICitation[]
  toolCalls: AIToolCallRecord[]
  approvals: AIApprovalRecord[]
}

export type AIConnectionStatus = 'connected' | 'reconnecting' | 'disconnected'

export type AISessionState = {
  id: string
  connection: AIConnectionStatus
  connectionSeq?: number
  messages: AIMessage[]
}

export type AIStoreState = {
  activeSessionId: string
  sessions: Record<string, AISessionState>
  seenEvents: Set<string>
}

export type AIEvent =
  | {
      type: 'message.start'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      /**
       * Monotonic execution generation assigned by the host/session snapshot. When present,
       * a message.start with a lower generation than the bound run is rejected as stale,
       * so a late start from an old run can never rotate the message back.
       */
      runGeneration?: number
      role: AIRole
      seq: number
    }
  | {
      type: 'message.delta'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      seq: number
      chunk: string
      visibility?: 'public' | 'private_reasoning'
    }
  | {
      type: 'message.stop'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      seq: number
    }
  | {
      type: 'message.done'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      seq: number
      finalText?: string
    }
  | {
      type: 'tool.update'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      seq: number
      toolCallId: string
      name: string
      status: AIToolStatus
      summary?: string
      safeArgs?: Record<string, string>
      rawSensitiveArgs?: unknown
      error?: string
    }
  | {
      type: 'citation.add'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      seq: number
      citation: AICitation
    }
  | {
      type: 'approval.update'
      sessionId: string
      eventId: string
      messageId: string
      runId?: string
      seq: number
      approval: AIApprovalRecord
    }
  | {
      type: 'connection.state'
      sessionId: string
      eventId: string
      runId?: string
      status: AIConnectionStatus
      seq: number
    }

export type AIEventDiagnosticCategory =
  /** 过期/无效事件：不进入有效正文窗口，或不影响终态与状态（越界片段、过期 runId、过期终态、幂等重复）。 */
  | 'stale'
  /** 合法补发：seq 落在有效序号窗口内的晚到/乱序片段，reducer 会正确插入，不属于异常。 */
  | 'backfill'
  /** 可恢复的协议异常（如同 seq 不同文本冲突、startSeq 之前的 delta），reducer 按确定规则收敛。 */
  | 'anomaly'

export type AIEventDiagnosticCode =
  | 'delta-before-start'
  | 'delta-out-of-window'
  | 'late-delta-after-terminal'
  | 'out-of-order-delta'
  | 'chunk-seq-conflict'
  | 'stale-terminal'
  | 'cross-run-event'
  | 'stale-run-start'
  | 'duplicate-event'

export type AIEventDiagnostic = {
  code: AIEventDiagnosticCode
  category: AIEventDiagnosticCategory
  severity: 'info' | 'warning'
  sessionId: string
  messageId?: string
  eventId: string
  runId?: string
  seq: number
  detail: string
}

const TERMINAL_TOOL_STATUSES = new Set<AIToolStatus>(['completed', 'denied', 'failed'])

/**
 * Unambiguous composite key:
 * - Uses `a:b` for simple colon-free IDs (preserves backwards-compatible key format).
 * - Uses length-prefixed `\u001f`-delimited encoding whenever either ID contains `:` or `\u001f`,
 *   making cross-session collisions mathematically impossible.
 */
function makeCompositeKey(a: string, b: string): string {
  if (!a.includes(':') && !b.includes(':') && !a.includes('\u001f') && !b.includes('\u001f')) {
    return `${a}:${b}`
  }
  return `\u001f${a.length}:${a}\u001f${b}`
}

function makeEventDedupeKey(event: { sessionId: string; eventId: string; runId?: string }): string {
  if (event.runId === undefined) return makeCompositeKey(event.sessionId, event.eventId)
  return makeCompositeKey(makeCompositeKey(event.sessionId, event.runId), event.eventId)
}

/* ------------------------------------------------------------------ *
 * Minimal persistent hash-array mapped trie (HAMT) with batch transients.
 * Used internally (non-enumerable metadata) so single-event updates do
 * not clone the whole seenEvents Set or a full delta Map per step. Nodes
 * carry an `owner` token: a token is only used inside one reducer/rebuild
 * invocation and never reused after publishing, so owned nodes may be
 * updated in place within that batch while prior snapshots (whose nodes
 * have different owner tokens) are always copied before mutation.
 * ------------------------------------------------------------------ */

type BranchNode<K, V> = {
  type: 'branch'
  mask: number
  children: TrieNode<K, V>[]
  /** Representative descendant hash; all descendants share prefix bits above this branch depth. */
  hash: number
  owner: number
}
type LeafNode<K, V> = {
  type: 'leaf'
  hash: number
  keys: K[]
  values: V[]
  owner: number
}
type TrieNode<K, V> = BranchNode<K, V> | LeafNode<K, V>

let nextTransientToken = 1
const EMPTY_TRIE_ROOT: BranchNode<unknown, unknown> = { type: 'branch', mask: 0, children: [], hash: 0, owner: 0 }

function emptyTrie<K, V>(): BranchNode<K, V> {
  return EMPTY_TRIE_ROOT as BranchNode<K, V>
}

function ownBranch<K, V>(node: BranchNode<K, V>, token: number): BranchNode<K, V> {
  return node.owner === token
    ? node
    : { type: 'branch', mask: node.mask, children: node.children.slice(), hash: node.hash, owner: token }
}

function ownLeaf<K, V>(node: LeafNode<K, V>, token: number): LeafNode<K, V> {
  return node.owner === token
    ? node
    : { type: 'leaf', hash: node.hash, keys: node.keys.slice(), values: node.values.slice(), owner: token }
}

function popcount32(value: number): number {
  let x = value - ((value >>> 1) & 0x55555555)
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333)
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24
}

function hashKey(key: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function hashNum(value: number): number {
  let h = value | 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

/** Insert an already-built subtree/leaf into `branch` at `shift` (splitting collisions into deeper branches). */
function putSubnodeOwned<K, V>(
  branch: BranchNode<K, V>,
  sub: TrieNode<K, V>,
  subHash: number,
  shift: number,
  token: number,
): void {
  const bit = 1 << ((subHash >>> shift) & 31)
  const pos = popcount32(branch.mask & (bit - 1))
  if ((branch.mask & bit) === 0) {
    branch.children.splice(pos, 0, sub)
    branch.mask |= bit
    return
  }
  const existing = branch.children[pos]!
  const nextShift = shift + 5
  const inner: BranchNode<K, V> = { type: 'branch', mask: 0, children: [], hash: subHash, owner: token }
  putSubnodeOwned(inner, existing, existing.hash, nextShift, token)
  putSubnodeOwned(inner, sub, subHash, nextShift, token)
  branch.children[pos] = inner
}

function trieAddFlag(
  node: TrieNode<string, boolean>,
  key: string,
  hash: number,
  shift: number,
  token: number,
): { node: TrieNode<string, boolean>; added: boolean } {
  if (node.type === 'leaf') {
    if (node.hash !== hash) {
      const branch: BranchNode<string, boolean> = { type: 'branch', mask: 0, children: [], hash, owner: token }
      putSubnodeOwned(branch, node, node.hash, shift, token)
      putSubnodeOwned(branch, { type: 'leaf', hash, keys: [key], values: [true], owner: token }, hash, shift, token)
      return { node: branch, added: true }
    }
    if (node.keys.indexOf(key) !== -1) return { node, added: false }
    const owned = ownLeaf(node, token)
    owned.keys.push(key)
    owned.values.push(true)
    return { node: owned, added: true }
  }

  const bit = 1 << ((hash >>> shift) & 31)
  const pos = popcount32(node.mask & (bit - 1))
  if ((node.mask & bit) === 0) {
    const owned = ownBranch(node, token)
    owned.children.splice(pos, 0, { type: 'leaf', hash, keys: [key], values: [true], owner: token })
    owned.mask |= bit
    return { node: owned, added: true }
  }

  const child = node.children[pos]!
  const res = trieAddFlag(child, key, hash, shift + 5, token)
  if (!res.added) return { node, added: false }
  const owned = ownBranch(node, token)
  owned.children[pos] = res.node
  return { node: owned, added: true }
}

type DeltaInsertAction = 'added' | 'replaced' | 'kept'

/** Insert public delta by seq using deterministic conflict policy (text equal -> keep; else preferDelta). */
function trieInsertDelta(
  node: TrieNode<number, DeltaValue>,
  key: number,
  hash: number,
  value: DeltaValue,
  shift: number,
  token: number,
): { node: TrieNode<number, DeltaValue>; action: DeltaInsertAction } {
  if (node.type === 'leaf') {
    if (node.hash !== hash) {
      const branch: BranchNode<number, DeltaValue> = { type: 'branch', mask: 0, children: [], hash, owner: token }
      putSubnodeOwned(branch, node, node.hash, shift, token)
      putSubnodeOwned(branch, { type: 'leaf', hash, keys: [key], values: [value], owner: token }, hash, shift, token)
      return { node: branch, action: 'added' }
    }
    const idx = node.keys.indexOf(key)
    if (idx !== -1) {
      const existing = node.values[idx]!
      if (existing.chunk.text === value.chunk.text || !preferDelta(existing, value)) {
        return { node, action: 'kept' }
      }
      const owned = ownLeaf(node, token)
      owned.values[idx] = value
      return { node: owned, action: 'replaced' }
    }
    const owned = ownLeaf(node, token)
    owned.keys.push(key)
    owned.values.push(value)
    return { node: owned, action: 'added' }
  }

  const bit = 1 << ((hash >>> shift) & 31)
  const pos = popcount32(node.mask & (bit - 1))
  if ((node.mask & bit) === 0) {
    const owned = ownBranch(node, token)
    owned.children.splice(pos, 0, { type: 'leaf', hash, keys: [key], values: [value], owner: token })
    owned.mask |= bit
    return { node: owned, action: 'added' }
  }
  const child = node.children[pos]!
  const res = trieInsertDelta(child, key, hash, value, shift + 5, token)
  if (res.action === 'kept') return { node, action: 'kept' }
  const owned = ownBranch(node, token)
  owned.children[pos] = res.node
  return { node: owned, action: res.action }
}

function trieTraverse<K, V>(node: TrieNode<K, V>, visit: (key: K, value: V) => void): void {
  if (node.type === 'leaf') {
    for (let i = 0; i < node.keys.length; i++) visit(node.keys[i]!, node.values[i]!)
    return
  }
  for (const child of node.children) trieTraverse(child, visit)
}

/* ------------------------------------------------------------------ *
 * Canonical stream model (P0-04)
 *
 * 规则摘要（完整说明见 docs/ai-media-components.md「消息回放」）：
 * 1. 因果序号窗口：公开文本只由满足 `seq >= firstSeq`（`firstSeq = startSeq === undefined ? 0 : startSeq + 1`）
 *    且 `seq < terminalSeq`（terminalSeq 未定义时无上限）的公开片段按 seq 升序拼接。
 *    - `message.start` 迟到会抬高 startSeq 并重新裁剪窗口，<= startSeq 的片段不进入正文。
 *    - 窗口外（含 >= terminalSeq）的片段即使迟到到达也不影响正文；若之后更高 seq 终态放宽窗口，
 *      已保留在片段索引中的片段按统一规则参与投影，因此与到达顺序无关。
 * 2. 终态优先级（纯函数于终态事件集合，与到达顺序无关）：
 *    - 更高 `seq` 的终态优先（高 seq `done` 覆盖低 seq `stop`，低 seq 迟到 `stop` 不覆盖高 seq `done`）。
 *    - 同 `seq` 时 `stop` 优先于 `done`（沿用文档「同序号停止优先」）。
 *    - 同 `seq` 同为 `done` 时，携带 `finalText` 的权威快照优先于无 `finalText`；仍有并列时按较小
 *      `finalText` / `eventId` 字典序确定唯一胜者。
 *    - `hasAuthoritativeFinalText` 仅由当前最高优先级终态是否为带 `finalText` 的 `done` 决定；
 *      一旦为 true，`content` 采用该权威快照且 `chunks` 为 `[]`，优先于片段拼接。
 * 3. 同 seq 不同 eventId 片段冲突：先比较 eventId 字典序（小者胜），再比较 text 字典序，保证顺序无关。
 * 4. 完成压缩：`compactCompleteMessage` 行为不变（completed 且片段恰好连续覆盖 [firstSeq, terminalSeq) 时
 *    `chunks` 清空为 `[]`，`content` 保留完整拼接文本）。内部片段索引与 `seenEvents` 通过非枚举元数据保存，
 *    `structuredClone` 后自动从公开字段重建且不影响去重正确性。
 * 5. runId 代次规则（简单可验证）：
 *    - 消息初始 `runId` 未绑定；首条携带非空 `runId` 的消息事件将其绑定到该代次（不重置已有片段）。
 *    - 已绑定 `runId = R` 后：`event.runId` 为 `undefined` 或等于 `R` 的事件按当前代次处理；
 *      `event.runId` 为其他非空值且非 `message.start` 的事件视为跨代次/过期事件忽略其负载（仍计入去重）。
 *    - 携带不同非空 `runId` 的 `message.start` 显式开启新执行代次：绑定新 `runId` 并重置片段索引、
 *      start/terminal、status、content、lastSeq，随后应用该 start。此后旧 runId 迟到事件均被忽略。
 *    - `seenEvents` 去重键在事件带 `runId` 时包含 `runId`，避免不同代次复用 eventId 互相误去重；
 *      `runId` 未定义时保持原有 `sessionId:eventId` 格式。同一 runId（及未指定 runId）内的任意事件排列均收敛一致。
 */

type StartChoice = { seq: number; role: AIRole; eventId: string }
type TerminalChoice = { seq: number; kind: 'stop' | 'done'; finalText?: string; eventId: string }
type DeltaValue = { chunk: AIMessageChunk; eventId: string }

type StreamMeta = {
  runId?: string
  runGeneration?: number
  retiredRunIds?: string[]
  deltas: TrieNode<number, DeltaValue>
  start?: StartChoice
  terminal?: TerminalChoice
  compacted: boolean
  authoritative: boolean
  maxWindowSeq: number
}

const STREAM_META_KEY = '__wiiAiStreamMeta'
const STORE_META_KEY = '__wiiAiStoreMeta'

function attachStreamMeta(msg: AIMessage, meta: StreamMeta): void {
  Object.defineProperty(msg, STREAM_META_KEY, {
    value: meta,
    enumerable: false,
    writable: true,
    configurable: true,
  })
}

function getStreamMeta(msg: AIMessage): StreamMeta | undefined {
  return (msg as unknown as Record<string, StreamMeta | undefined>)[STREAM_META_KEY]
}

function betterStart(current: StartChoice | undefined, candidate: StartChoice): StartChoice {
  if (!current) return candidate
  if (candidate.seq !== current.seq) return candidate.seq > current.seq ? candidate : current
  return candidate.eventId < current.eventId ? candidate : current
}

function betterTerminal(current: TerminalChoice | undefined, candidate: TerminalChoice): TerminalChoice {
  if (!current) return candidate
  if (candidate.seq !== current.seq) return candidate.seq > current.seq ? candidate : current
  if (candidate.kind !== current.kind) return candidate.kind === 'stop' ? candidate : current
  const cHas = candidate.finalText !== undefined
  const pHas = current.finalText !== undefined
  if (cHas !== pHas) return cHas ? candidate : current
  if (cHas && pHas && candidate.finalText !== current.finalText) {
    return candidate.finalText! < current.finalText! ? candidate : current
  }
  return candidate.eventId < current.eventId ? candidate : current
}

/** Deterministic winner for two distinct-eventId public deltas sharing one seq. */
function preferDelta(existing: DeltaValue, next: DeltaValue): boolean {
  if (existing.eventId !== next.eventId) return next.eventId < existing.eventId
  return next.chunk.text < existing.chunk.text
}

function buildMetaFromPublicMessage(msg: AIMessage, token: number): StreamMeta {
  let deltas: TrieNode<number, DeltaValue> = emptyTrie<number, DeltaValue>()
  for (const chunk of msg.chunks) {
    deltas = trieInsertDelta(deltas, chunk.seq, hashNum(chunk.seq), { chunk: { seq: chunk.seq, text: chunk.text }, eventId: '' }, 0, token).node
  }
  const start: StartChoice | undefined = msg.startSeq === undefined
    ? undefined
    : { seq: msg.startSeq, role: msg.role, eventId: '' }
  let terminal: TerminalChoice | undefined
  if (msg.terminalSeq !== undefined && (msg.status === 'stopped' || msg.status === 'completed')) {
    terminal = {
      seq: msg.terminalSeq,
      kind: msg.status === 'stopped' ? 'stop' : 'done',
      ...(msg.status === 'completed' && msg.hasAuthoritativeFinalText ? { finalText: msg.content } : {}),
      eventId: '',
    }
  }
  let maxWindowSeq = -Infinity
  for (const chunk of msg.chunks) if (chunk.seq > maxWindowSeq) maxWindowSeq = chunk.seq
  if (msg.status === 'completed' && msg.terminalSeq !== undefined && msg.chunks.length === 0 && !msg.hasAuthoritativeFinalText) {
    maxWindowSeq = Math.max(msg.terminalSeq - 1, -Infinity)
  }
  const compacted = msg.status === 'completed' && msg.chunks.length === 0 && !msg.hasAuthoritativeFinalText
  return {
    ...(msg.runId !== undefined ? { runId: msg.runId } : {}),
    ...(msg.runGeneration !== undefined ? { runGeneration: msg.runGeneration } : {}),
    deltas,
    ...(start ? { start } : {}),
    ...(terminal ? { terminal } : {}),
    compacted,
    authoritative: Boolean(msg.hasAuthoritativeFinalText),
    maxWindowSeq,
  }
}

function getOrRebuildMeta(msg: AIMessage, token: number): StreamMeta {
  return getStreamMeta(msg) ?? buildMetaFromPublicMessage(msg, token)
}

export function createAIStore(initialSessionId: string): AIStoreState {
  return {
    activeSessionId: initialSessionId,
    sessions: {
      [initialSessionId]: {
        id: initialSessionId,
        connection: 'connected',
        connectionSeq: -Infinity,
        messages: [],
      },
    },
    seenEvents: new Set<string>(),
  }
}

function ensureSession(state: AIStoreState, sessionId: string): AISessionState {
  return (
    Object.hasOwn(state.sessions, sessionId) ? state.sessions[sessionId]! : {
      id: sessionId,
      connection: 'connected',
      connectionSeq: -Infinity,
      messages: [],
    }
  )
}

function createEmptyMessage(sessionId: string, messageId: string, role: AIRole): AIMessage {
  return {
    id: messageId,
    sessionId,
    role,
    status: 'streaming',
    lastSeq: -Infinity,
    terminalSeq: undefined,
    hasAuthoritativeFinalText: false,
    chunks: [],
    content: '',
    citations: [],
    toolCalls: [],
    approvals: [],
  }
}

// Without a start marker a missing first delta may still arrive at sequence zero.
function compactCompleteMessage(msg: AIMessage) {
  if (msg.status !== 'completed' || msg.terminalSeq === undefined || !msg.chunks.length) return
  const first = msg.startSeq === undefined ? 0 : msg.startSeq + 1
  if (msg.chunks.length === msg.terminalSeq - first &&
      msg.chunks.every((chunk, i) => chunk.seq === first + i)) {
    msg.chunks = []
  }
}

type MsgWork = {
  session: AISessionState
  index: number
  baseMsg: AIMessage
  baseRole: AIRole
  baseMeta: StreamMeta
  runId?: string
  runGeneration?: number
  retiredRunIds: Set<string>
  deltas: TrieNode<number, DeltaValue>
  start?: StartChoice
  terminal?: TerminalChoice
  streamDirty: boolean
  boundsDirty: boolean
  appendOnly: boolean
  appended: DeltaValue[]
  toolCalls?: AIToolCallRecord[]
  toolDirty: boolean
  citations?: AICitation[]
  citationsDirty: boolean
  approvals?: AIApprovalRecord[]
  approvalsDirty: boolean
}

function isInsideWindow(seq: number, startSeq: number | undefined, terminalSeq: number | undefined): boolean {
  const firstSeq = startSeq === undefined ? 0 : startSeq + 1
  if (seq < firstSeq) return false
  return terminalSeq === undefined || seq < terminalSeq
}

function sameChunks(a: AIMessageChunk[], b: AIMessageChunk[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.seq !== b[i]!.seq || a[i]!.text !== b[i]!.text) return false
  }
  return true
}

function materializeWork(work: MsgWork): AIMessage {
  const { baseMsg } = work
  const streamChanged =
    work.streamDirty || work.runId !== work.baseMeta.runId || work.runGeneration !== work.baseMeta.runGeneration

  if (!streamChanged) {
    if (!work.toolDirty && !work.citationsDirty && !work.approvalsDirty) {
      // Ensure rebuilt meta is cached for subsequent incremental steps.
      if (!getStreamMeta(baseMsg)) attachStreamMeta(baseMsg, work.baseMeta)
      return baseMsg
    }
    const next: AIMessage = {
      ...baseMsg,
      ...(work.citationsDirty && work.citations ? { citations: work.citations } : {}),
      ...(work.toolDirty && work.toolCalls ? { toolCalls: work.toolCalls } : {}),
      ...(work.approvalsDirty && work.approvals ? { approvals: work.approvals } : {}),
    }
    attachStreamMeta(next, work.baseMeta)
    return next
  }

  const startSeq = work.start?.seq
  const terminalSeq = work.terminal?.seq
  const status: AIMessage['status'] = !work.terminal
    ? 'streaming'
    : work.terminal.kind === 'stop' ? 'stopped' : 'completed'
  const authoritative = work.terminal?.kind === 'done' && work.terminal.finalText !== undefined
  const role = work.start ? work.start.role : work.baseRole

  const baseMeta = work.baseMeta
  const canAppendFast =
    work.appendOnly &&
    !baseMeta.compacted &&
    !baseMeta.authoritative &&
    !work.boundsDirty &&
    !authoritative

  let chunks: AIMessageChunk[]
  let content: string
  let lastSeq: number

  if (authoritative) {
    chunks = []
    content = work.terminal!.finalText!
    let maxSeq = -Infinity
    trieTraverse(work.deltas, (key) => {
      if (isInsideWindow(key, startSeq, terminalSeq) && key > maxSeq) maxSeq = key
    })
    lastSeq = maxSeq
  } else if (canAppendFast) {
    const appendedChunks = work.appended.map(a => a.chunk)
    chunks = appendedChunks.length === 0
      ? baseMsg.chunks
      : baseMsg.chunks.concat(appendedChunks)
    const appendText = appendedChunks.length === 1
      ? appendedChunks[0]!.text
      : appendedChunks.map(c => c.text).join('')
    content = baseMsg.content + appendText
    lastSeq = work.appended.length > 0
      ? work.appended[work.appended.length - 1]!.chunk.seq
      : baseMeta.maxWindowSeq
  } else {
    const entries: Array<{ seq: number; value: DeltaValue }> = []
    trieTraverse(work.deltas, (key, value) => {
      if (isInsideWindow(key, startSeq, terminalSeq)) entries.push({ seq: key, value })
    })
    entries.sort((a, b) => a.seq - b.seq)
    const sortedChunks = entries.map(e => e.value.chunk)
    chunks = !baseMeta.compacted && sameChunks(baseMsg.chunks, sortedChunks) ? baseMsg.chunks : sortedChunks
    content = sortedChunks.map(c => c.text).join('')
    lastSeq = entries.length ? entries[entries.length - 1]!.seq : -Infinity
  }

  const next: AIMessage = {
    id: baseMsg.id,
    sessionId: baseMsg.sessionId,
    role,
    status,
    lastSeq,
    ...(startSeq !== undefined ? { startSeq } : {}),
    ...(terminalSeq !== undefined ? { terminalSeq } : {}),
    hasAuthoritativeFinalText: authoritative,
    ...(work.runId !== undefined ? { runId: work.runId } : {}),
    ...(work.runGeneration !== undefined ? { runGeneration: work.runGeneration } : {}),
    chunks,
    content,
    citations: work.citationsDirty && work.citations ? work.citations : baseMsg.citations,
    toolCalls: work.toolDirty && work.toolCalls ? work.toolCalls : baseMsg.toolCalls,
    approvals: work.approvalsDirty && work.approvals ? work.approvals : baseMsg.approvals,
  }
  compactCompleteMessage(next)
  attachStreamMeta(next, {
    ...(work.runId !== undefined ? { runId: work.runId } : {}),
    ...(work.runGeneration !== undefined ? { runGeneration: work.runGeneration } : {}),
    ...(work.retiredRunIds.size > 0 ? { retiredRunIds: Array.from(work.retiredRunIds) } : {}),
    deltas: work.deltas,
    ...(work.start ? { start: work.start } : {}),
    ...(work.terminal ? { terminal: work.terminal } : {}),
    compacted: next.chunks.length === 0 && status === 'completed' && !authoritative,
    authoritative,
    maxWindowSeq: next.lastSeq,
  })
  return next
}

/**
 * Unified reducer for both single-event and batch processing.
 * Guarantees `reduceAIEvents(state, events)` === `events.reduce(reduceAIEvent, state)`.
 *
 * `seenEvents` 在 reducer 产出的 state 上以惰性原生 Set getter 暴露：
 * - 平时通过持久化 HAMT 做 O(1)~O(log N) 去重判断，单条事件不再整表复制 Set；
 * - 首次读取 `state.seenEvents`（或 `structuredClone` / 展开运算符读取）时一次性物化为原生 Set 并缓存，
 *   保持 `seenEvents instanceof Set`、`structuredClone`、`.size`、`.values()` 等全部原生语义，不做窗口淘汰。
 */
export function reduceAIEvents(state: AIStoreState, events: AIEvent[]): AIStoreState {
  if (events.length === 0) return state

  const token = nextTransientToken++
  const storeMeta = (state as unknown as Record<string, { seenRoot?: TrieNode<string, boolean> } | undefined>)[STORE_META_KEY]
  let seenRoot: TrieNode<string, boolean> = storeMeta?.seenRoot ?? emptyTrie<string, boolean>()
  if (!storeMeta?.seenRoot && state.seenEvents.size > 0) {
    for (const key of state.seenEvents) seenRoot = trieAddFlag(seenRoot, key, hashKey(key), 0, token).node
  }
  let addedCount = 0

  let sessions: Record<string, AISessionState> = state.sessions
  const clonedSessions = new Set<string>()

  const getMutableSession = (sessionId: string): AISessionState => {
    if (!clonedSessions.has(sessionId)) {
      if (sessions === state.sessions) sessions = { ...state.sessions }
      const base = ensureSession(state, sessionId)
      sessions[sessionId] = { ...base, messages: base.messages.slice() }
      clonedSessions.add(sessionId)
    }
    return sessions[sessionId]!
  }

  const works = new Map<string, MsgWork>()
  let lastWorkKey = ''
  let lastWork: MsgWork | undefined

  const getWork = (sessionId: string, messageId: string, role: AIRole): MsgWork => {
    const wKey = makeCompositeKey(sessionId, messageId)
    if (lastWork && lastWorkKey === wKey) return lastWork
    const existing = works.get(wKey)
    if (existing) {
      lastWorkKey = wKey
      lastWork = existing
      return existing
    }
    const session = getMutableSession(sessionId)
    let idx = session.messages.findIndex(m => m.id === messageId)
    let baseMsg: AIMessage
    if (idx === -1) {
      baseMsg = createEmptyMessage(sessionId, messageId, role)
      session.messages.push(baseMsg)
      idx = session.messages.length - 1
    } else {
      baseMsg = session.messages[idx]!
    }
    const baseMeta = getOrRebuildMeta(baseMsg, token)
    const work: MsgWork = {
      session,
      index: idx,
      baseMsg,
      baseRole: baseMeta.start ? baseMeta.start.role : baseMsg.role,
      baseMeta,
      ...(baseMeta.runId !== undefined ? { runId: baseMeta.runId } : {}),
      ...(baseMeta.runGeneration !== undefined ? { runGeneration: baseMeta.runGeneration } : {}),
      retiredRunIds: new Set(baseMeta.retiredRunIds ?? []),
      deltas: baseMeta.deltas,
      ...(baseMeta.start ? { start: baseMeta.start } : {}),
      ...(baseMeta.terminal ? { terminal: baseMeta.terminal } : {}),
      streamDirty: false,
      boundsDirty: false,
      appendOnly: !baseMeta.compacted && !baseMeta.authoritative,
      appended: [],
      toolDirty: false,
      citationsDirty: false,
      approvalsDirty: false,
    }
    works.set(wKey, work)
    lastWorkKey = wKey
    lastWork = work
    return work
  }

  for (const event of events) {
    const dedupeKey = makeEventDedupeKey(event)
    const dedupeRes = trieAddFlag(seenRoot, dedupeKey, hashKey(dedupeKey), 0, token)
    if (!dedupeRes.added) continue
    addedCount++
    seenRoot = dedupeRes.node

    if (event.type === 'connection.state') {
      const session = getMutableSession(event.sessionId)
      const prevConnSeq = session.connectionSeq ?? -Infinity
      if (event.seq >= prevConnSeq) {
        session.connection = event.status
        session.connectionSeq = event.seq
      }
      continue
    }

    // runId 代次隔离预检（非 start 事件跨代次混入直接忽略负载，不触碰消息与 session 克隆）
    if (event.type !== 'message.start' && event.runId !== undefined) {
      const knownMsg = ensureSession(state, event.sessionId).messages.find(m => m.id === event.messageId)
      const wKey = makeCompositeKey(event.sessionId, event.messageId)
      const existingWork = works.get(wKey)
      const boundRun = existingWork ? existingWork.runId : knownMsg?.runId
      if (boundRun !== undefined && event.runId !== boundRun) continue
    }

    const work = getWork(
      event.sessionId,
      event.messageId,
      event.type === 'message.start' ? event.role : 'assistant',
    )
    if (event.type === 'message.start') {
      const incomingGeneration = event.runGeneration
      if (incomingGeneration !== undefined && (!Number.isInteger(incomingGeneration) || incomingGeneration < 0)) {
        continue
      }
      const currentGeneration = work.runGeneration
      let rotate = false

      // A runId that has already been superseded can never become current again, even if
      // its delayed message.start arrives with a new eventId and no runGeneration ordering.
      if (event.runId !== undefined && work.retiredRunIds.has(event.runId)) continue

      if (incomingGeneration !== undefined) {
        if (currentGeneration !== undefined) {
          if (incomingGeneration < currentGeneration) continue
          if (incomingGeneration === currentGeneration) {
            // Same generation cannot silently swap runId; a conflicting late start is stale.
            if (event.runId !== undefined && work.runId !== undefined && event.runId !== work.runId) continue
          } else {
            // Increasing generation is authoritative new execution; require a runId to bind.
            if (event.runId === undefined) continue
            rotate = true
          }
        } else if (event.runId !== undefined && work.runId !== undefined && event.runId !== work.runId) {
          // First generation-aware start after a legacy (unversioned) run opens a new execution.
          rotate = true
        }
      } else {
        if (
          currentGeneration !== undefined &&
          event.runId !== undefined &&
          work.runId !== undefined &&
          event.runId !== work.runId
        ) {
          // Once a generation is bound, an unversioned start trying to rotate is stale.
          continue
        }
        if (
          currentGeneration === undefined &&
          event.runId !== undefined &&
          work.runId !== undefined &&
          event.runId !== work.runId
        ) {
          // Legacy contract: different runId start explicitly opens a new execution.
          rotate = true
        }
      }

      if (rotate) {
        // Execution records (stream, tools, approvals, citations) belong to one run and must
        // never leak into the new generation.
        if (work.runId !== undefined) work.retiredRunIds.add(work.runId)
        work.deltas = emptyTrie<number, DeltaValue>()
        work.start = undefined
        work.terminal = undefined
        work.runId = event.runId
        if (incomingGeneration !== undefined) work.runGeneration = incomingGeneration
        work.streamDirty = true
        work.boundsDirty = true
        work.appendOnly = false
        work.appended = []
        work.toolCalls = []
        work.toolDirty = true
        work.citations = []
        work.citationsDirty = true
        work.approvals = []
        work.approvalsDirty = true
      } else {
        if (incomingGeneration !== undefined && work.runGeneration !== incomingGeneration) {
          work.runGeneration = incomingGeneration
          work.streamDirty = true
        }
        if (event.runId !== undefined && work.runId === undefined) {
          work.runId = event.runId
          work.streamDirty = true
        }
      }

      const candidate: StartChoice = { seq: event.seq, role: event.role, eventId: event.eventId }
      const chosen = betterStart(work.start, candidate)
      if (chosen !== work.start) {
        work.start = chosen
        work.streamDirty = true
        work.boundsDirty = true
        work.appendOnly = false
      }
    } else if (event.type === 'message.delta') {
      if (event.visibility === 'private_reasoning') continue
      if (event.runId !== undefined && work.runId === undefined) {
        work.runId = event.runId
        work.streamDirty = true
      }
      if (!Number.isInteger(event.seq)) continue

      const value: DeltaValue = { chunk: { seq: event.seq, text: event.chunk }, eventId: event.eventId }
      const ins = trieInsertDelta(work.deltas, event.seq, hashNum(event.seq), value, 0, token)
      if (ins.action !== 'kept') {
        work.deltas = ins.node
        work.streamDirty = true
      }
      if (ins.action === 'added') {
        const inWindow = isInsideWindow(event.seq, work.start?.seq, work.terminal?.seq)
        if (work.appendOnly && !work.boundsDirty && !work.baseMeta.compacted && inWindow) {
          const prevAppendSeq = work.appended.length > 0
            ? work.appended[work.appended.length - 1]!.chunk.seq
            : work.baseMeta.maxWindowSeq
          if (event.seq > prevAppendSeq) {
            work.appended.push(value)
          } else {
            work.appendOnly = false
          }
        } else {
          work.appendOnly = false
        }
      } else if (ins.action === 'replaced') {
        work.appendOnly = false
      }
    } else if (event.type === 'message.stop' || event.type === 'message.done') {
      if (event.runId !== undefined && work.runId === undefined) {
        work.runId = event.runId
        work.streamDirty = true
      }
      const candidate: TerminalChoice = event.type === 'message.stop'
        ? { seq: event.seq, kind: 'stop', eventId: event.eventId }
        : {
            seq: event.seq,
            kind: 'done',
            ...(event.finalText !== undefined ? { finalText: event.finalText } : {}),
            eventId: event.eventId,
          }
      const chosen = betterTerminal(work.terminal, candidate)
      if (chosen !== work.terminal) {
        work.terminal = chosen
        work.streamDirty = true
        work.boundsDirty = true
        work.appendOnly = false
      }
    } else if (event.type === 'tool.update') {
      if (event.runId !== undefined && work.runId === undefined) {
        work.runId = event.runId
        work.streamDirty = true
      }
      const toolCalls = work.toolCalls ?? work.baseMsg.toolCalls.slice()
      const idx = toolCalls.findIndex(t => t.id === event.toolCallId)
      const prev = idx !== -1 ? toolCalls[idx] : undefined
      if (prev) {
        const prevSeq = prev.lastSeq ?? -Infinity
        if (event.seq < prevSeq) continue
        if (TERMINAL_TOOL_STATUSES.has(prev.status) && !TERMINAL_TOOL_STATUSES.has(event.status) && event.seq <= prevSeq) {
          continue
        }
      }
      const record: AIToolCallRecord = {
        id: event.toolCallId,
        name: event.name,
        status: event.status,
        summary: event.summary,
        safeArgs: event.safeArgs,
        error: event.error,
        lastSeq: event.seq,
      }
      if (idx === -1) toolCalls.push(record)
      else toolCalls[idx] = record
      work.toolCalls = toolCalls
      work.toolDirty = true
    } else if (event.type === 'citation.add') {
      if (event.runId !== undefined && work.runId === undefined) {
        work.runId = event.runId
        work.streamDirty = true
      }
      const citations = work.citations ?? work.baseMsg.citations.slice()
      if (!citations.some(c => c.id === event.citation.id)) {
        citations.push(event.citation)
        work.citations = citations
        work.citationsDirty = true
      }
    } else if (event.type === 'approval.update') {
      if (event.runId !== undefined && work.runId === undefined) {
        work.runId = event.runId
        work.streamDirty = true
      }
      const approvals = work.approvals ?? work.baseMsg.approvals.slice()
      const idx = approvals.findIndex(a => a.id === event.approval.id)
      const prev = idx !== -1 ? approvals[idx] : undefined
      if (prev && prev.lastSeq !== undefined && event.seq < prev.lastSeq) {
        continue
      }
      const nextApproval: AIApprovalRecord = { ...event.approval, lastSeq: event.seq }
      if (idx === -1) approvals.push(nextApproval)
      else approvals[idx] = nextApproval
      work.approvals = approvals
      work.approvalsDirty = true
    }
  }

  if (addedCount === 0) return state

  for (const work of works.values()) {
    const nextMsg = materializeWork(work)
    work.session.messages[work.index] = nextMsg
  }

  const nextState = {
    activeSessionId: state.activeSessionId,
    sessions,
  } as AIStoreState

  let cachedSet: Set<string> | undefined
  Object.defineProperty(nextState, 'seenEvents', {
    enumerable: true,
    configurable: true,
    get() {
      if (!cachedSet) {
        const set = new Set<string>()
        trieTraverse(seenRoot, key => set.add(key))
        cachedSet = set
      }
      return cachedSet
    },
  })
  Object.defineProperty(nextState, STORE_META_KEY, {
    value: { seenRoot },
    enumerable: false,
    writable: true,
    configurable: true,
  })
  return nextState
}

export function reduceAIEvent(state: AIStoreState, event: AIEvent): AIStoreState {
  return reduceAIEvents(state, [event])
}

/* ------------------------------------------------------------------ *
 * Pure sequence diagnostics
 * ------------------------------------------------------------------ */

type AnalysisMessage = {
  boundRunId?: string
  runGeneration?: number
  retiredRunIds?: Set<string>
  startSeq?: number
  terminal?: TerminalChoice
  deltas: Map<number, { text: string; eventId: string; runId?: string }>
  lastArrivalMaxSeq?: number
  flaggedDeltaIds: Set<string>
}

/**
 * 纯函数诊断：分析给定 AIEvent 序列中的异常与可恢复事件，不修改输入，也不改变 reducer 收敛行为。
 * 通过返回项的 `category` 明确区分：
 * - `'stale'`：过期/无效事件（终态后越界片段、越界窗口片段、旧 runId 混入、低优先级迟到终态、重复 eventId）；
 * - `'backfill'`：合法补发（seq 在有效窗口内的晚到/乱序片段，reducer 正常插入正文）；
 * - `'anomaly'`：协议异常但可恢复（startSeq 之前的 delta、同 seq 文本冲突）。
 */
export function getAIEventDiagnostics(events: readonly AIEvent[]): AIEventDiagnostic[] {
  const diagnostics: AIEventDiagnostic[] = []
  const seen = new Set<string>()
  const byMessage = new Map<string, AnalysisMessage>()

  const push = (
    ev: AIEvent,
    code: AIEventDiagnosticCode,
    category: AIEventDiagnosticCategory,
    severity: 'info' | 'warning',
    detail: string,
    messageId?: string,
  ) => {
    diagnostics.push({
      code,
      category,
      severity,
      sessionId: ev.sessionId,
      ...(messageId !== undefined ? { messageId } : {}),
      eventId: ev.eventId,
      ...(ev.runId !== undefined ? { runId: ev.runId } : {}),
      seq: ev.seq,
      detail,
    })
  }

  for (const ev of events) {
    const dedupeKey = makeEventDedupeKey(ev)
    if (seen.has(dedupeKey)) {
      push(ev, 'duplicate-event', 'stale', 'info', `eventId 重复重放，幂等忽略（${dedupeKey}）`, ev.type === 'connection.state' ? undefined : ev.messageId)
      continue
    }
    seen.add(dedupeKey)
    if (ev.type === 'connection.state') continue

    const msgKey = makeCompositeKey(ev.sessionId, ev.messageId)
    let am = byMessage.get(msgKey)
    if (!am) {
      am = { deltas: new Map(), flaggedDeltaIds: new Set() }
      byMessage.set(msgKey, am)
    }

    if (ev.type === 'message.start') {
      const incomingGeneration = ev.runGeneration
      if (incomingGeneration !== undefined && (!Number.isInteger(incomingGeneration) || incomingGeneration < 0)) {
        push(ev, 'stale-run-start', 'stale', 'warning', `runGeneration=${String(ev.runGeneration)} 不是非负整数，已忽略该 start`, ev.messageId)
        continue
      }
      const currentGeneration = am.runGeneration
      let rotate = false
      let stale = false
      if (ev.runId !== undefined && am.retiredRunIds?.has(ev.runId)) {
        stale = true
      } else if (incomingGeneration !== undefined) {
        if (currentGeneration !== undefined) {
          if (incomingGeneration < currentGeneration) stale = true
          else if (incomingGeneration === currentGeneration) {
            if (ev.runId !== undefined && am.boundRunId !== undefined && ev.runId !== am.boundRunId) stale = true
          } else if (ev.runId === undefined) {
            stale = true
          } else {
            rotate = true
          }
        } else if (ev.runId !== undefined && am.boundRunId !== undefined && ev.runId !== am.boundRunId) {
          rotate = true
        }
      } else if (currentGeneration !== undefined && ev.runId !== undefined && am.boundRunId !== undefined && ev.runId !== am.boundRunId) {
        stale = true
      } else if (currentGeneration === undefined && ev.runId !== undefined && am.boundRunId !== undefined && ev.runId !== am.boundRunId) {
        rotate = true
      }

      if (stale) {
        push(
          ev,
          'stale-run-start',
          'stale',
          'warning',
          `message.start（runId=${ev.runId ?? '未定义'}, runGeneration=${incomingGeneration ?? '未定义'}）晚于当前权威代次（runId=${am.boundRunId ?? '未定义'}, runGeneration=${currentGeneration ?? '未定义'}），已忽略`,
          ev.messageId,
        )
        continue
      }
      if (rotate) {
        if (am.boundRunId !== undefined) {
          am.retiredRunIds ??= new Set<string>()
          am.retiredRunIds.add(am.boundRunId)
        }
        am.deltas.clear()
        am.terminal = undefined
        am.startSeq = undefined
        am.lastArrivalMaxSeq = undefined
        am.flaggedDeltaIds.clear()
        am.boundRunId = ev.runId
        if (incomingGeneration !== undefined) am.runGeneration = incomingGeneration
      } else {
        if (incomingGeneration !== undefined) am.runGeneration = incomingGeneration
        if (am.boundRunId === undefined && ev.runId !== undefined) am.boundRunId = ev.runId
      }
      am.startSeq = am.startSeq === undefined ? ev.seq : Math.max(am.startSeq, ev.seq)
      for (const [seq, entry] of am.deltas) {
        if (seq <= am.startSeq && !am.flaggedDeltaIds.has(entry.eventId)) {
          push(
            { ...ev, eventId: entry.eventId, seq, runId: entry.runId },
            'delta-before-start',
            'anomaly',
            'warning',
            `片段 seq=${seq} 早于/等于迟到的 startSeq=${am.startSeq}，已被窗口裁剪`,
            ev.messageId,
          )
          am.flaggedDeltaIds.add(entry.eventId)
        }
      }
      continue
    }

    if (ev.runId !== undefined) {
      if (am.boundRunId === undefined) {
        am.boundRunId = ev.runId
      } else if (ev.runId !== am.boundRunId) {
        push(ev, 'cross-run-event', 'stale', 'warning', `事件 runId=${ev.runId} 与当前绑定代次 runId=${am.boundRunId} 不一致，已按跨代次混入忽略`, ev.messageId)
        continue
      }
    }

    if (ev.type === 'message.delta') {
      if (ev.visibility === 'private_reasoning') continue

      const prev = am.deltas.get(ev.seq)
      if (prev && prev.text !== ev.chunk) {
        push(ev, 'chunk-seq-conflict', 'anomaly', 'warning', `seq=${ev.seq} 出现不同文本（"${prev.text}" vs "${ev.chunk}"），按确定性 eventId 字典序规则收敛`, ev.messageId)
      }

      if (ev.seq < 0 || (am.startSeq !== undefined && ev.seq <= am.startSeq)) {
        push(ev, 'delta-before-start', 'anomaly', 'warning', `片段 seq=${ev.seq} 不在 startSeq=${am.startSeq ?? '未定义'} 之后的有效区间`, ev.messageId)
        am.flaggedDeltaIds.add(ev.eventId)
      } else if (am.terminal && ev.seq >= am.terminal.seq) {
        push(ev, 'late-delta-after-terminal', 'stale', 'warning', `终态后到达且超出终态边界：seq=${ev.seq} >= terminalSeq=${am.terminal.seq}，属于过期片段`, ev.messageId)
        am.flaggedDeltaIds.add(ev.eventId)
      } else if (am.terminal !== undefined || (am.lastArrivalMaxSeq !== undefined && ev.seq < am.lastArrivalMaxSeq)) {
        push(ev, 'out-of-order-delta', 'backfill', 'info', `seq=${ev.seq} 晚到/乱序到达但位于有效序号窗口内，属于合法补发并已正确插入`, ev.messageId)
      }

      am.lastArrivalMaxSeq = am.lastArrivalMaxSeq === undefined ? ev.seq : Math.max(am.lastArrivalMaxSeq, ev.seq)
      if (!prev) {
        am.deltas.set(ev.seq, { text: ev.chunk, eventId: ev.eventId, ...(ev.runId !== undefined ? { runId: ev.runId } : {}) })
      } else if (prev.text !== ev.chunk && ev.eventId < prev.eventId) {
        am.deltas.set(ev.seq, { text: ev.chunk, eventId: ev.eventId, ...(ev.runId !== undefined ? { runId: ev.runId } : {}) })
      }
    } else if (ev.type === 'message.stop' || ev.type === 'message.done') {
      const candidate: TerminalChoice = ev.type === 'message.stop'
        ? { seq: ev.seq, kind: 'stop', eventId: ev.eventId }
        : {
            seq: ev.seq,
            kind: 'done',
            ...(ev.finalText !== undefined ? { finalText: ev.finalText } : {}),
            eventId: ev.eventId,
          }
      const chosen = betterTerminal(am.terminal, candidate)
      if (am.terminal && chosen !== candidate) {
        push(ev, 'stale-terminal', 'stale', 'warning', `终态 seq=${ev.seq} (${ev.type}) 优先级低于当前终态 seq=${am.terminal.seq} (${am.terminal.kind})，不能回退终态`, ev.messageId)
      }
      am.terminal = chosen
    }
  }

  // Final window pass: catch out-of-window deltas that arrived before start/terminal was known.
  for (const ev of events) {
    if (ev.type !== 'message.delta' || ev.visibility === 'private_reasoning') continue
    const am = byMessage.get(makeCompositeKey(ev.sessionId, ev.messageId))
    if (!am || am.flaggedDeltaIds.has(ev.eventId)) continue
    // Only check the event once (dedupe by eventId for events sharing runId or absent runId)
    am.flaggedDeltaIds.add(ev.eventId)
    if (isInsideWindow(ev.seq, am.startSeq, am.terminal?.seq)) continue
    push(
      ev,
      'delta-out-of-window',
      'stale',
      'warning',
      `片段 seq=${ev.seq} 超出最终有效序号窗口 (startSeq=${am.startSeq ?? '无'}, terminalSeq=${am.terminal?.seq ?? '无'})，不计入正文`,
      ev.messageId,
    )
  }

  return diagnostics
}

/** 与 `getAIEventDiagnostics` 等价的语义化别名（返回诊断列表，空数组表示无异常）。 */
export const validateAIEventSequence = getAIEventDiagnostics
