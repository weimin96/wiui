/**
 * Pure immutable dock tree engine for DockLayout.
 * Zero React/DOM dependencies. Convention: an empty dock tree is represented as `null`
 * everywhere except `createDockTree([])` and `reconcileDockTree(...)` which return a base
 * `group-0` group node so callers can render an empty drop surface without special cases.
 */

export type DockDirection = 'row' | 'column'
export type DockDropSide = 'left' | 'right' | 'top' | 'bottom' | 'center'

export type DockGroupNode = {
  type: 'group'
  id: string
  panelIds: string[]
  activePanelId: string | null
}

export type DockSplitNode = {
  type: 'split'
  id: string
  direction: DockDirection
  children: DockNode[]
  sizes: number[]
}

export type DockNode = DockGroupNode | DockSplitNode
export type DockTree = DockNode | null

const EMPTY_BASE_GROUP_ID = 'group-0'

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function uniqueStrings(values: readonly unknown[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const value of values) {
    if (isNonEmptyString(value) && !seen.has(value)) {
      seen.add(value)
      out.push(value)
    }
  }
  return out
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

/**
 * Normalizes positive finite weights to sum to 1 with exact last-element remainder
 * compensation so `sizes` never drifts after repeated resizes.
 */
function normalizeWeights(weights: readonly number[]): number[] {
  const count = weights.length
  if (count === 0) return []
  if (count === 1) return [1]

  const clean = weights.map(w => (Number.isFinite(w) && w > 0 ? w : 0))
  const maxWeight = clean.reduce((m, w) => (w > m ? w : m), 0)
  if (!(maxWeight > 0)) {
    const equal = 1 / count
    const out = Array.from({ length: count - 1 }, () => equal)
    out.push(1 - equal * (count - 1))
    return out
  }

  const scaled = clean.map(w => w / maxWeight)
  const total = scaled.reduce((a, b) => a + b, 0)
  const out: number[] = []
  let acc = 0
  for (let i = 0; i < count - 1; i += 1) {
    const share = scaled[i]! / total
    out.push(share)
    acc += share
  }
  const last = 1 - acc
  out.push(last > 0 ? last : scaled[count - 1]! / total)
  return out
}

function sideDirection(side: string): DockDirection {
  return side === 'left' || side === 'right' ? 'row' : 'column'
}

function groupHasId(root: DockTree, groupId: string): boolean {
  return collectDockGroups(root).some(g => g.id === groupId)
}

function collectUsedIds(root: DockTree): Set<string> {
  const ids = new Set<string>()
  const walk = (node: DockNode) => {
    ids.add(node.id)
    if (node.type === 'split') node.children.forEach(walk)
  }
  if (root) walk(root)
  return ids
}

function allocateId(prefix: 'group' | 'split', used: Set<string>): string {
  let index = 0
  let candidate = `${prefix}-${index}`
  while (used.has(candidate)) {
    index += 1
    candidate = `${prefix}-${index}`
  }
  used.add(candidate)
  return candidate
}

/**
 * Internal structural normalizer:
 * - drops groups with zero panelIds (unless root base group is explicitly requested by callers)
 * - collapses 0-child / 1-child splits and flattens adjacent splits of the same direction
 * - keeps split sizes normalized to 1 and repairs group activePanelId
 */
function normalizeNode(node: DockTree, preserveEmptyGroupId?: string): DockTree {
  if (!node) return null

  if (node.type === 'group') {
    const panelIds = uniqueStrings(Array.isArray(node.panelIds) ? node.panelIds : [])
    if (panelIds.length === 0 && node.id !== preserveEmptyGroupId) return null
    const activePanelId =
      node.activePanelId && panelIds.includes(node.activePanelId)
        ? node.activePanelId
        : (panelIds[0] ?? null)
    return { type: 'group', id: node.id, panelIds, activePanelId }
  }

  const rawChildren = Array.isArray(node.children) ? node.children : []
  const rawSizes = Array.isArray(node.sizes) ? node.sizes : []
  const entries: Array<{ node: DockNode; weight: number }> = []

  for (let i = 0; i < rawChildren.length; i += 1) {
    const child = normalizeNode(rawChildren[i] ?? null)
    if (!child) continue
    const weight =
      typeof rawSizes[i] === 'number' && Number.isFinite(rawSizes[i]) && rawSizes[i]! > 0
        ? rawSizes[i]!
        : 1
    if (child.type === 'split' && child.direction === node.direction) {
      child.children.forEach((grandChild, j) => {
        entries.push({ node: grandChild, weight: weight * (child.sizes[j] ?? 1) })
      })
    } else {
      entries.push({ node: child, weight })
    }
  }

  if (entries.length === 0) return null
  if (entries.length === 1) return entries[0]!.node

  return {
    type: 'split',
    id: node.id,
    direction: node.direction === 'column' ? 'column' : 'row',
    children: entries.map(e => e.node),
    sizes: normalizeWeights(entries.map(e => e.weight)),
  }
}

function mapGroups(
  node: DockNode,
  visit: (group: DockGroupNode) => DockGroupNode | null,
): DockNode | null {
  if (node.type === 'group') return visit(node)
  const children: DockNode[] = []
  const sizes: number[] = []
  node.children.forEach((child, i) => {
    const mapped = mapGroups(child, visit)
    if (mapped) {
      children.push(mapped)
      sizes.push(node.sizes[i] ?? 1)
    }
  })
  if (children.length === 0) return null
  return {
    type: 'split',
    id: node.id,
    direction: node.direction,
    children,
    sizes: normalizeWeights(sizes),
  }
}

function insertGroupAtGroup(
  root: DockTree,
  groupId: string,
  insert: (target: DockGroupNode) => DockNode,
  fallback: () => DockNode,
): DockTree {
  if (!root) return normalizeNode(fallback())
  let replaced = false
  const walk = (node: DockNode): DockNode => {
    if (node.type === 'group') {
      if (!replaced && node.id === groupId) {
        replaced = true
        return insert(node)
      }
      return node
    }
    return {
      ...node,
      children: node.children.map(walk),
      sizes: [...node.sizes],
    }
  }
  const next = walk(root)
  if (!replaced) {
    return normalizeNode(fallback())
  }
  return normalizeNode(next)
}

function splitAroundRoot(
  root: DockNode,
  newGroup: DockNode,
  side: 'left' | 'right' | 'top' | 'bottom',
  ratio: number,
): DockSplitNode {
  const direction = sideDirection(side)
  const children = side === 'left' || side === 'top' ? [newGroup, root] : [root, newGroup]
  const sizes = side === 'left' || side === 'top' ? [ratio, 1 - ratio] : [1 - ratio, ratio]
  return { type: 'split', id: '', direction, children, sizes }
}

function insertAtRootEdge(
  cleaned: DockTree,
  panelId: string,
  side: 'left' | 'right' | 'top' | 'bottom',
  ratio: number,
  used: Set<string>,
): DockNode {
  const groupId = allocateId('group', used)
  const newGroup: DockGroupNode = {
    type: 'group',
    id: groupId,
    panelIds: [panelId],
    activePanelId: panelId,
  }
  if (!cleaned) return newGroup

  const direction = sideDirection(side)
  const splitId = allocateId('split', used)
  if (cleaned.type === 'split' && cleaned.direction === direction) {
    // Insert directly into an existing same-direction root split and rescale sibling shares.
    const scale = 1 - ratio
    const sizes = cleaned.sizes.map(s => s * scale)
    if (side === 'left' || side === 'top') {
      sizes.unshift(ratio)
      return { type: 'split', id: cleaned.id, direction, children: [newGroup, ...cleaned.children], sizes: normalizeWeights(sizes) }
    }
    sizes.push(ratio)
    return { type: 'split', id: cleaned.id, direction, children: [...cleaned.children, newGroup], sizes: normalizeWeights(sizes) }
  }

  const rawSplit = splitAroundRoot(cleaned, newGroup, side, ratio)
  return { ...rawSplit, id: splitId, sizes: normalizeWeights(rawSplit.sizes) }
}

function parseNode(raw: unknown, depth: number): DockNode | null {
  if (depth > 64 || !raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  if (rec.type === 'group') {
    if (!isNonEmptyString(rec.id) || !Array.isArray(rec.panelIds)) return null
    if (!rec.panelIds.every(id => isNonEmptyString(id))) return null
    if (rec.activePanelId !== null && typeof rec.activePanelId !== 'string') return null
    return {
      type: 'group',
      id: rec.id,
      panelIds: [...rec.panelIds],
      activePanelId: rec.activePanelId,
    }
  }
  if (rec.type === 'split') {
    if (
      !isNonEmptyString(rec.id) ||
      (rec.direction !== 'row' && rec.direction !== 'column') ||
      !Array.isArray(rec.children) ||
      rec.children.length === 0 ||
      !Array.isArray(rec.sizes) ||
      rec.sizes.length !== rec.children.length
    ) {
      return null
    }
    if (!rec.sizes.every(s => typeof s === 'number' && Number.isFinite(s) && s > 0)) return null
    const children: DockNode[] = []
    for (const child of rec.children) {
      const parsedChild = parseNode(child, depth + 1)
      if (!parsedChild) return null
      children.push(parsedChild)
    }
    return {
      type: 'split',
      id: rec.id,
      direction: rec.direction,
      children,
      sizes: [...(rec.sizes as number[])],
    }
  }
  return null
}

/** Creates a single group containing deduplicated non-empty panel ids. */
export function createDockTree(panelIds: readonly string[]): DockTree {
  const ids = uniqueStrings(Array.isArray(panelIds) ? panelIds : [])
  return {
    type: 'group',
    id: EMPTY_BASE_GROUP_ID,
    panelIds: ids,
    activePanelId: ids[0] ?? null,
  }
}

/**
 * Moves `panelId` from its previous group (if any) to the requested target.
 * Empty groups/splits are pruned and adjacent same-direction splits are flattened.
 * Empty tree convention: intermediate empty results are `null`; a valid `panelId` is always
 * placed back so `dockPanelInTree` never loses a non-empty panel id. Returns `null` only when
 * the root becomes empty (not reachable with a non-empty panelId) or input is invalid.
 */
export function dockPanelInTree(
  root: DockTree,
  panelId: string,
  target: { type: 'group'; groupId: string; side: DockDropSide } | { type: 'edge'; side: 'left' | 'right' | 'top' | 'bottom' },
  ratio = 0.25,
): DockTree {
  if (!isNonEmptyString(panelId) || !target || typeof target !== 'object') {
    return root ? normalizeNode(root) : null
  }
  const r = clampNumber(ratio, 0.1, 0.45, 0.25)
  const cleaned = removePanelFromTree(root, panelId)
  const used = collectUsedIds(root)
  used.add(panelId)

  if (target.type === 'edge') {
    const side =
      target.side === 'left' || target.side === 'right' || target.side === 'top' || target.side === 'bottom'
        ? target.side
        : 'right'
    return normalizeNode(insertAtRootEdge(cleaned, panelId, side, r, used))
  }

  if (target.side === 'center') {
    const targetGroupId = target.groupId
    if (cleaned && groupHasId(cleaned, targetGroupId)) {
      const next = mapGroups(cleaned, group =>
        group.id === targetGroupId
          ? { ...group, panelIds: [...group.panelIds.filter(id => id !== panelId), panelId], activePanelId: panelId }
          : group,
      )
      return normalizeNode(next)
    }
    // Target group missing (e.g. it vanished when removing panelId): fall back to first group or a new group.
    const groups = collectDockGroups(cleaned)
    const firstGroup = groups[0]
    if (cleaned && firstGroup) {
      const next = mapGroups(cleaned, group =>
        group.id === firstGroup.id
          ? { ...group, panelIds: [...group.panelIds.filter(id => id !== panelId), panelId], activePanelId: panelId }
          : group,
      )
      return normalizeNode(next)
    }
    const preferredId =
      isNonEmptyString(targetGroupId) && !collectUsedIds(cleaned).has(targetGroupId)
        ? targetGroupId
        : allocateId('group', used)
    const newGroup: DockGroupNode = {
      type: 'group',
      id: preferredId,
      panelIds: [panelId],
      activePanelId: panelId,
    }
    used.add(preferredId)
    return newGroup
  }

  const side = target.side
  if (side !== 'left' && side !== 'right' && side !== 'top' && side !== 'bottom') {
    return normalizeNode(cleaned)
  }
  const direction = sideDirection(side)
  const targetGroupId = target.groupId
  const usedBeforeInsert = new Set(used)

  if (!groupHasId(cleaned, targetGroupId)) {
    // Self-edge drag of a group that became empty (or invalid groupId): fall back to root edge insertion.
    return normalizeNode(insertAtRootEdge(cleaned, panelId, side, r, used))
  }

  const newGroupId = allocateId('group', usedBeforeInsert)

  const newGroup: DockGroupNode = {
    type: 'group',
    id: newGroupId,
    panelIds: [panelId],
    activePanelId: panelId,
  }
  const splitId = allocateId('split', usedBeforeInsert)
  return insertGroupAtGroup(
    cleaned,
    targetGroupId,
    targetGroup => {
      const children = side === 'left' || side === 'top' ? [newGroup, targetGroup] : [targetGroup, newGroup]
      const sizes = side === 'left' || side === 'top' ? [r, 1 - r] : [1 - r, r]
      return { type: 'split', id: splitId, direction, children, sizes: normalizeWeights(sizes) }
    },
    () => insertAtRootEdge(cleaned, panelId, side, r, used),
  ) as DockTree
}

/** Removes `panelId` everywhere and prunes empty groups/splits; returns `null` when no panels remain. */
export function removePanelFromTree(root: DockTree, panelId: string): DockTree {
  if (!root) return null
  const mapped = mapGroups(root, group => {
    if (!group.panelIds.includes(panelId)) {
      const activePanelId =
        group.activePanelId && group.panelIds.includes(group.activePanelId)
          ? group.activePanelId
          : (group.panelIds[0] ?? null)
      return { ...group, panelIds: [...group.panelIds], activePanelId }
    }
    const panelIds = group.panelIds.filter(id => id !== panelId)
    if (panelIds.length === 0) return null
    const activePanelId =
      group.activePanelId && panelIds.includes(group.activePanelId) ? group.activePanelId : (panelIds[0] ?? null)
    return { ...group, panelIds, activePanelId }
  })
  return normalizeNode(mapped)
}

/** Sets `activePanelId` only when the group exists and contains `panelId`. */
export function setActiveDockPanel(root: DockTree, groupId: string, panelId: string): DockTree {
  if (!root) return null
  const next = mapGroups(root, group =>
    group.id === groupId && group.panelIds.includes(panelId) ? { ...group, activePanelId: panelId } : group,
  )
  return normalizeNode(next) ?? root
}

/**
 * Adjusts two adjacent children of `splitId` at `leftChildIndex` and `leftChildIndex + 1`
 * while preserving their combined share. `nextLeftShareOfPair` is clamped to
 * `[minPairShare, 1 - minPairShare]` after clamping `minPairShare` itself to `[0.05, 0.49]`.
 */
export function resizeDockSplit(
  root: DockTree,
  splitId: string,
  leftChildIndex: number,
  nextLeftShareOfPair: number,
  minPairShare = 0.1,
): DockTree {
  if (!root) return null
  const minShare = clampNumber(minPairShare, 0.05, 0.49, 0.1)
  let found = false

  const walk = (node: DockNode): DockNode => {
    if (node.type === 'group') return { ...node, panelIds: [...node.panelIds] }
    if (
      !found &&
      node.id === splitId &&
      Number.isInteger(leftChildIndex) &&
      leftChildIndex >= 0 &&
      leftChildIndex < node.children.length - 1
    ) {
      found = true
      const i = leftChildIndex
      const sizes = node.sizes.map(s => (Number.isFinite(s) && s > 0 ? s : 1))
      const pairSum = (sizes[i] ?? 0) + (sizes[i + 1] ?? 0)
      const share = clampNumber(nextLeftShareOfPair, minShare, 1 - minShare, 0.5)
      const nextSizes = [...sizes]
      nextSizes[i] = pairSum * share
      nextSizes[i + 1] = pairSum * (1 - share)
      return {
        ...node,
        children: node.children.map(walk),
        sizes: normalizeWeights(nextSizes),
      }
    }
    return { ...node, children: node.children.map(walk), sizes: normalizeWeights([...node.sizes]) }
  }

  const next = walk(root)
  return found ? next : root
}

/** Collects all group nodes in depth-first visual order. */
export function collectDockGroups(root: DockTree): DockGroupNode[] {
  const out: DockGroupNode[] = []
  const walk = (node: DockNode) => {
    if (node.type === 'group') out.push(node)
    else node.children.forEach(walk)
  }
  if (root) walk(root)
  return out
}

/** Collects unique panel ids across all groups in depth-first order. */
export function collectDockedPanelIds(root: DockTree): string[] {
  const ids: string[] = []
  for (const group of collectDockGroups(root)) {
    for (const id of group.panelIds) ids.push(id)
  }
  return uniqueStrings(ids)
}

/**
 * Aligns tree with `validPanelIds`: removes invalid/duplicate panel ids, collapses empty
 * groups/splits, repairs activePanelId, and appends missing valid ids to the last group
 * (or creates `group-0`). Never returns `null`.
 */
export function reconcileDockTree(root: DockTree | null, validPanelIds: readonly string[]): DockTree {
  const valid = uniqueStrings(Array.isArray(validPanelIds) ? validPanelIds : [])
  const validSet = new Set(valid)
  const seen = new Set<string>()

  const filterNode = (node: DockNode): DockNode | null => {
    if (node.type === 'group') {
      const panelIds = (Array.isArray(node.panelIds) ? node.panelIds : []).filter(id => {
        if (!validSet.has(id) || seen.has(id)) return false
        seen.add(id)
        return true
      })
      const activePanelId =
        node.activePanelId && panelIds.includes(node.activePanelId)
          ? node.activePanelId
          : (panelIds[0] ?? null)
      return { type: 'group', id: isNonEmptyString(node.id) ? node.id : EMPTY_BASE_GROUP_ID, panelIds, activePanelId }
    }
    const children: DockNode[] = []
    const weights: number[] = []
    node.children.forEach((child, i) => {
      const filtered = filterNode(child)
      if (filtered) {
        children.push(filtered)
        weights.push(node.sizes?.[i] ?? 1)
      }
    })
    if (children.length === 0) return null
    return { type: 'split', id: node.id, direction: node.direction, children, sizes: normalizeWeights(weights) }
  }

  const cleaned = root ? normalizeNode(filterNode(root)) : null
  const missing = valid.filter(id => !seen.has(id))

  if (!cleaned) {
    return {
      type: 'group',
      id: EMPTY_BASE_GROUP_ID,
      panelIds: missing,
      activePanelId: missing[0] ?? null,
    }
  }

  if (missing.length === 0) return cleaned

  const groups = collectDockGroups(cleaned)
  const lastGroup = groups[groups.length - 1]
  if (lastGroup) {
    const next = mapGroups(cleaned, group =>
      group.id === lastGroup.id
        ? { ...group, panelIds: [...group.panelIds, ...missing] }
        : group,
    )
    return normalizeNode(next) ?? cleaned
  }

  return { type: 'group', id: EMPTY_BASE_GROUP_ID, panelIds: [...missing], activePanelId: missing[0] ?? null }
}

/** Serializes a dock tree into a versioned JSON string (`{ schemaVersion: 1, tree }`). */
export function serializeDockTree(tree: DockTree): string {
  return JSON.stringify({ schemaVersion: 1, tree })
}

/**
 * Safely parses a serialized dock tree (JSON string or already-parsed object).
 * Returns `null` on malformed JSON, non-object payload, `schemaVersion !== 1`, or invalid
 * group/split structure (never throws). Repairs sizes normalization and activePanelId; when
 * `validPanelIds` is supplied, runs `reconcileDockTree` and returns a non-null tree.
 */
export function parseDockTree(raw: string | unknown, validPanelIds?: readonly string[]): DockTree | null {
  try {
    const parsed: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object') return null
    const rec = parsed as Record<string, unknown>
    if (rec.schemaVersion !== 1 || !('tree' in rec)) return null

    const rawTree = rec.tree
    let tree: DockTree = null
    if (rawTree !== null) {
      const validated = parseNode(rawTree, 0)
      if (!validated) return null
      tree = normalizeNode(validated)
    }

    if (Array.isArray(validPanelIds)) {
      return reconcileDockTree(tree, validPanelIds)
    }
    return tree
  } catch {
    return null
  }
}

/**
 * Computes the drop zone of a group rect at viewport coordinates `(clientX, clientY)`.
 * Outer band width is `edgeRatio` (clamped to `[0.05, 0.4]`, default 0.25) measured as a
 * fraction of width/height. Overlapping edge bands resolve deterministically to the closest
 * normalized edge distance (ties broken in left -> top -> right -> bottom order).
 */
export function computeDockDropZone(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  edgeRatio = 0.25,
): DockDropSide {
  if (
    !rect ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0 ||
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top)
  ) {
    return 'center'
  }
  const ratio = clampNumber(edgeRatio, 0.05, 0.4, 0.25)
  const nx = (clientX - rect.left) / rect.width
  const ny = (clientY - rect.top) / rect.height

  const distances: Array<{ side: DockDropSide; distance: number }> = [
    { side: 'left', distance: nx },
    { side: 'top', distance: ny },
    { side: 'right', distance: 1 - nx },
    { side: 'bottom', distance: 1 - ny },
  ]

  let best: { side: DockDropSide; distance: number } | null = null
  for (const candidate of distances) {
    if (!best || candidate.distance < best.distance) best = candidate
  }
  if (best && best.distance < ratio) return best.side
  return 'center'
}
