import { useRef, type ComponentPropsWithRef } from 'react'
import {
  countActiveFilterRules,
  createFilterGroup,
  isFilterGroup,
  type FilterCombinator,
  type FilterGroup,
  type FilterOperator,
  type FilterRule,
} from '@weimin96/wiui-interaction'
import { Button } from './button.js'
import { Checkbox } from './checkbox.js'
import { cn } from './cn.js'
import { Input } from './input.js'
import { Select } from './select.js'

export type QueryBuilderField = {
  id: string
  label: string
  type?: 'text' | 'number' | 'boolean' | 'select'
  options?: Array<{ value: string; label: string }>
}

export type QueryBuilderOperatorOption = {
  value: FilterOperator
  label: string
}

export type QueryBuilderProps = Omit<ComponentPropsWithRef<'div'>, 'onChange'> & {
  fields: QueryBuilderField[]
  value: FilterGroup
  onChange: (next: FilterGroup) => void
  /** Maximum nesting depth for sub-groups. Default 2. */
  maxDepth?: number
  operators?: QueryBuilderOperatorOption[]
  addRuleLabel?: string
  addGroupLabel?: string
  andLabel?: string
  orLabel?: string
  valuePlaceholder?: string
}

const DEFAULT_OPERATORS: QueryBuilderOperatorOption[] = [
  { value: 'contains', label: 'Contains' },
  { value: 'eq', label: 'Equals' },
  { value: 'neq', label: 'Not equals' },
  { value: 'starts_with', label: 'Starts with' },
  { value: 'gt', label: '>' },
  { value: 'gte', label: '>=' },
  { value: 'lt', label: '<' },
  { value: 'lte', label: '<=' },
  { value: 'is_empty', label: 'Is empty' },
  { value: 'is_not_empty', label: 'Is not empty' },
]

function operatorNeedsValue(op: FilterOperator): boolean {
  return op !== 'is_empty' && op !== 'is_not_empty'
}

export function QueryBuilder({
  fields,
  value,
  onChange,
  maxDepth = 2,
  operators = DEFAULT_OPERATORS,
  addRuleLabel = 'Add rule',
  addGroupLabel = 'Add group',
  andLabel = 'AND',
  orLabel = 'OR',
  valuePlaceholder = 'Value...',
  className,
  ...props
}: QueryBuilderProps) {
  const seqRef = useRef(1)
  const nextId = (prefix: string) => `${prefix}-${seqRef.current++}`
  const defaultField = fields[0]?.id ?? 'field'

  const renderGroup = (
    group: FilterGroup,
    depth: number,
    onGroupChange: (updated: FilterGroup) => void,
    onRemoveGroup?: () => void,
  ) => {
    const toggleCombinator = () => {
      const nextComb: FilterCombinator = group.combinator === 'and' ? 'or' : 'and'
      onGroupChange({ ...group, combinator: nextComb })
    }

    const addRule = () => {
      const newRule: FilterRule = {
        id: nextId('rule'),
        field: defaultField,
        operator: operators[0]?.value ?? 'contains',
        value: '',
        enabled: true,
      }
      onGroupChange({ ...group, rules: [...group.rules, newRule] })
    }

    const addNestedGroup = () => {
      const sub = createFilterGroup(group.combinator === 'and' ? 'or' : 'and', [
        {
          id: nextId('rule'),
          field: defaultField,
          operator: operators[0]?.value ?? 'contains',
          value: '',
          enabled: true,
        },
      ], nextId('group'))
      onGroupChange({ ...group, rules: [...group.rules, sub] })
    }

    const updateNode = (index: number, nextNode: FilterRule | FilterGroup) => {
      onGroupChange({
        ...group,
        rules: group.rules.map((n, i) => (i === index ? nextNode : n)),
      })
    }

    const removeNode = (index: number) => {
      onGroupChange({
        ...group,
        rules: group.rules.filter((_, i) => i !== index),
      })
    }

    return (
      <div
        key={group.id}
        data-wii-query-group=""
        data-depth={depth}
        className="wii-query-builder-group"
      >
        <div className="wii-query-builder-group-head">
          <Button
            type="button"
            size="xs"
            variant="secondary"
            data-combinator={group.combinator}
            onClick={toggleCombinator}
          >
            {group.combinator === 'and' ? andLabel : orLabel}
          </Button>
          <Button type="button" size="xs" variant="outline" onClick={addRule}>
            {addRuleLabel}
          </Button>
          {depth < maxDepth && (
            <Button type="button" size="xs" variant="ghost" onClick={addNestedGroup}>
              {addGroupLabel}
            </Button>
          )}
          {onRemoveGroup && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              aria-label={`Remove group ${group.id}`}
              onClick={onRemoveGroup}
            >
              ×
            </Button>
          )}
        </div>

        <div className="wii-query-builder-rules">
          {group.rules.map((node, index) => {
            if (isFilterGroup(node)) {
              return renderGroup(
                node,
                depth + 1,
                updated => updateNode(index, updated),
                () => removeNode(index),
              )
            }
            const fieldDef = fields.find(f => f.id === node.field)
            const needsVal = operatorNeedsValue(node.operator)
            const isEnabled = node.enabled !== false

            return (
              <div
                key={node.id}
                data-wii-query-rule=""
                data-disabled={!isEnabled ? '' : undefined}
                className="wii-query-builder-rule"
              >
                <Checkbox
                  size="sm"
                  aria-label={`Toggle rule ${index + 1}`}
                  checked={isEnabled}
                  className="wii-query-builder-toggle"
                  onCheckedChange={checked => updateNode(index, { ...node, enabled: checked })}
                />
                <div className="wii-query-builder-field">
                  <Select
                    aria-label={`Rule ${index + 1} field`}
                    value={node.field}
                    onValueChange={field => updateNode(index, { ...node, field })}
                    options={fields.map(f => ({ value: f.id, label: f.label }))}
                  />
                </div>
                <div className="wii-query-builder-op">
                  <Select
                    aria-label={`Rule ${index + 1} operator`}
                    value={node.operator}
                    onValueChange={op => updateNode(index, { ...node, operator: op as FilterOperator })}
                    options={operators}
                  />
                </div>
                {needsVal && (
                  <div className="wii-query-builder-val">
                    {fieldDef?.type === 'select' && fieldDef.options ? (
                      <Select
                        aria-label={`Rule ${index + 1} value`}
                        value={String(node.value ?? '')}
                        onValueChange={val => updateNode(index, { ...node, value: val })}
                        options={fieldDef.options}
                      />
                    ) : (
                      <Input
                        aria-label={`Rule ${index + 1} value`}
                        type={fieldDef?.type === 'number' ? 'number' : 'text'}
                        placeholder={valuePlaceholder}
                        value={String(node.value ?? '')}
                        onChange={e => updateNode(index, { ...node, value: e.target.value })}
                      />
                    )}
                  </div>
                )}
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  aria-label={`Remove rule ${index + 1}`}
                  onClick={() => removeNode(index)}
                >
                  ×
                </Button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div
      {...props}
      data-wii-query-builder=""
      data-active-rules={countActiveFilterRules(value)}
      className={cn('wii-query-builder', className)}
    >
      {renderGroup(value, 0, onChange)}
    </div>
  )
}
