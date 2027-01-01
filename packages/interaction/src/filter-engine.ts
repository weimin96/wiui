/**
 * Framework-agnostic structured query & filter engine for DataGrid, DataTable,
 * QueryBuilder/FilterBuilder UIs, and AI-generated filter specifications.
 */

export type FilterCombinator = 'and' | 'or'

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'is_empty'
  | 'is_not_empty'
  | 'in'

export type FilterValue = string | number | boolean | null | ReadonlyArray<string | number | boolean>

export type FilterRule = {
  id: string
  field: string
  operator: FilterOperator
  value?: FilterValue
  /** Disabled rules are kept in the tree for UI editing but skipped during evaluation. */
  enabled?: boolean
}

export type FilterGroup = {
  id: string
  combinator: FilterCombinator
  rules: ReadonlyArray<FilterRule | FilterGroup>
}

export function isFilterGroup(node: FilterRule | FilterGroup): node is FilterGroup {
  return 'combinator' in node && Array.isArray(node.rules)
}

export function createFilterGroup(
  combinator: FilterCombinator = 'and',
  rules: ReadonlyArray<FilterRule | FilterGroup> = [],
  id = 'root',
): FilterGroup {
  return { id, combinator, rules }
}

function isEmptyValue(val: unknown): boolean {
  if (val === null || val === undefined) return true
  if (typeof val === 'string') return val.trim() === ''
  if (Array.isArray(val)) return val.length === 0
  return false
}

function toComparableNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val)
    if (Number.isFinite(n)) return n
  }
  return null
}

function resolveField(row: Record<string, unknown>, field: string): unknown {
  if (field in row) return row[field]
  if (!field.includes('.')) return undefined
  let cursor: unknown = row
  for (const seg of field.split('.')) {
    if (cursor === null || cursor === undefined || typeof cursor !== 'object') return undefined
    cursor = (cursor as Record<string, unknown>)[seg]
  }
  return cursor
}

export function evaluateFilterRule<T extends Record<string, unknown>>(row: T, rule: FilterRule): boolean {
  if (rule.enabled === false) return true
  const raw = resolveField(row, rule.field)
  const target = rule.value

  switch (rule.operator) {
    case 'is_empty':
      return isEmptyValue(raw)
    case 'is_not_empty':
      return !isEmptyValue(raw)
    case 'eq': {
      if (typeof raw === 'boolean' && typeof target === 'string') {
        return raw === (target.toLowerCase() === 'true')
      }
      const numRaw = toComparableNumber(raw)
      const numTarget = toComparableNumber(target)
      if (numRaw !== null && numTarget !== null) return numRaw === numTarget
      return String(raw ?? '').toLowerCase() === String(target ?? '').toLowerCase()
    }
    case 'neq': {
      return !evaluateFilterRule(row, { ...rule, operator: 'eq' })
    }
    case 'contains':
      return String(raw ?? '').toLowerCase().includes(String(target ?? '').toLowerCase())
    case 'not_contains':
      return !String(raw ?? '').toLowerCase().includes(String(target ?? '').toLowerCase())
    case 'starts_with':
      return String(raw ?? '').toLowerCase().startsWith(String(target ?? '').toLowerCase())
    case 'ends_with':
      return String(raw ?? '').toLowerCase().endsWith(String(target ?? '').toLowerCase())
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const numRaw = toComparableNumber(raw)
      const numTarget = toComparableNumber(target)
      if (numRaw === null || numTarget === null) return false
      if (rule.operator === 'gt') return numRaw > numTarget
      if (rule.operator === 'gte') return numRaw >= numTarget
      if (rule.operator === 'lt') return numRaw < numTarget
      return numRaw <= numTarget
    }
    case 'in': {
      const list = Array.isArray(target)
        ? target
        : typeof target === 'string'
          ? target.split(',').map(s => s.trim()).filter(Boolean)
          : []
      const normalizedRaw = String(raw ?? '').toLowerCase()
      return list.some(item => String(item).toLowerCase() === normalizedRaw)
    }
  }
}

export function evaluateFilterGroup<T extends Record<string, unknown>>(row: T, group: FilterGroup): boolean {
  const activeNodes = group.rules.filter(node => (isFilterGroup(node) ? true : node.enabled !== false))
  if (activeNodes.length === 0) return true
  if (group.combinator === 'or') {
    return activeNodes.some(node =>
      isFilterGroup(node) ? evaluateFilterGroup(row, node) : evaluateFilterRule(row, node),
    )
  }
  return activeNodes.every(node =>
    isFilterGroup(node) ? evaluateFilterGroup(row, node) : evaluateFilterRule(row, node),
  )
}

export function filterRowsByGroup<T extends Record<string, unknown>>(
  rows: readonly T[],
  group: FilterGroup,
): T[] {
  if (countActiveFilterRules(group) === 0) return [...rows]
  return rows.filter(row => evaluateFilterGroup(row, group))
}

export function countActiveFilterRules(group: FilterGroup): number {
  let count = 0
  for (const node of group.rules) {
    if (isFilterGroup(node)) count += countActiveFilterRules(node)
    else if (node.enabled !== false) count += 1
  }
  return count
}
