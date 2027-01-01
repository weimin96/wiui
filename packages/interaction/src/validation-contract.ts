/**
 * Shared validation & submission contract for Form, DataGrid, and PropertyGrid.
 * Ensures identical field validation rules and error messages across all data-entry surfaces.
 */

export type FieldValidationRule<
  Value = unknown,
  RecordObj extends Record<string, unknown> = Record<string, unknown>,
> = {
  /** Require a non-empty value (string/array/number/boolean). Pass a string for a custom error message. */
  required?: boolean | string
  /** Minimum numeric value. */
  min?: number | { value: number; message: string }
  /** Maximum numeric value. */
  max?: number | { value: number; message: string }
  /** Minimum string length. */
  minLength?: number | { value: number; message: string }
  /** Maximum string length. */
  maxLength?: number | { value: number; message: string }
  /** Regular expression that string values must match. */
  pattern?: RegExp | { value: RegExp; message: string }
  /** Custom validator returning an error message string, or undefined/null when valid. */
  custom?: (value: Value, record: RecordObj) => string | undefined | null
}

export type SharedValidationSchema<
  RecordObj extends Record<string, unknown> = Record<string, unknown>,
> = {
  validateField: <K extends keyof RecordObj & string>(
    field: K,
    value: unknown,
    record?: RecordObj,
  ) => string | undefined
  validateRecord: (record: RecordObj) => Record<string, string>
  /** Adapter compatible with `DataGridColumn['validate']`. */
  toGridColumnValidator: <K extends keyof RecordObj & string>(
    field: K,
  ) => (value: unknown, row: RecordObj) => string | undefined
  /** Adapter compatible with `PropertyGrid` field validation. */
  toPropertyValidator: <K extends keyof RecordObj & string>(
    field: K,
  ) => (value: unknown, record?: RecordObj) => string | undefined
}

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim().length === 0
  if (Array.isArray(value)) return value.length === 0
  return false
}

function evaluateRule<RecordObj extends Record<string, unknown>>(
  field: string,
  value: unknown,
  rule: FieldValidationRule<unknown, RecordObj>,
  record: RecordObj,
): string | undefined {
  if (rule.required) {
    if (isEmptyValue(value)) {
      return typeof rule.required === 'string' ? rule.required : `${field} is required`
    }
  }

  if (isEmptyValue(value)) {
    return rule.custom ? (rule.custom(value, record) ?? undefined) : undefined
  }

  if (rule.min !== undefined) {
    const limit = typeof rule.min === 'number' ? rule.min : rule.min.value
    const msg = typeof rule.min === 'number' ? `${field} must be >= ${limit}` : rule.min.message
    const num = typeof value === 'number' ? value : Number(value)
    if (!Number.isFinite(num) || num < limit) return msg
  }

  if (rule.max !== undefined) {
    const limit = typeof rule.max === 'number' ? rule.max : rule.max.value
    const msg = typeof rule.max === 'number' ? `${field} must be <= ${limit}` : rule.max.message
    const num = typeof value === 'number' ? value : Number(value)
    if (!Number.isFinite(num) || num > limit) return msg
  }

  if (rule.minLength !== undefined) {
    const limit = typeof rule.minLength === 'number' ? rule.minLength : rule.minLength.value
    const msg =
      typeof rule.minLength === 'number'
        ? `${field} must be at least ${limit} characters`
        : rule.minLength.message
    if (String(value).length < limit) return msg
  }

  if (rule.maxLength !== undefined) {
    const limit = typeof rule.maxLength === 'number' ? rule.maxLength : rule.maxLength.value
    const msg =
      typeof rule.maxLength === 'number'
        ? `${field} must be at most ${limit} characters`
        : rule.maxLength.message
    if (String(value).length > limit) return msg
  }

  if (rule.pattern !== undefined) {
    const regex = rule.pattern instanceof RegExp ? rule.pattern : rule.pattern.value
    const msg =
      rule.pattern instanceof RegExp ? `${field} format is invalid` : rule.pattern.message
    if (!regex.test(String(value))) return msg
  }

  if (rule.custom) {
    const err = rule.custom(value, record)
    if (err) return err
  }

  return undefined
}

/**
 * Builds a single declarative validation schema reusable across Form, DataGrid, and PropertyGrid.
 */
export function createSharedValidationSchema<
  RecordObj extends Record<string, unknown> = Record<string, unknown>,
>(
  rules: Partial<{ [K in keyof RecordObj & string]: FieldValidationRule<RecordObj[K], RecordObj> }>,
): SharedValidationSchema<RecordObj> {
  const validateField = <K extends keyof RecordObj & string>(
    field: K,
    value: unknown,
    record?: RecordObj,
  ): string | undefined => {
    const rule = rules[field]
    if (!rule) return undefined
    return evaluateRule(
      field,
      value,
      rule as FieldValidationRule<unknown, RecordObj>,
      (record ?? {}) as RecordObj,
    )
  }

  const validateRecord = (record: RecordObj): Record<string, string> => {
    const errors: Record<string, string> = {}
    for (const field of Object.keys(rules) as Array<keyof RecordObj & string>) {
      const err = validateField(field, record[field], record)
      if (err) errors[field] = err
    }
    return errors
  }

  return {
    validateField,
    validateRecord,
    toGridColumnValidator: field => (value, row) => validateField(field, value, row),
    toPropertyValidator: field => (value, record) => validateField(field, value, record),
  }
}
