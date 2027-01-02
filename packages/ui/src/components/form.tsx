import {
  cloneElement,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Button, type ButtonProps } from './button.js'
import { cn } from './cn.js'
import {
  createTranslator,
  useLocale,
  useText,
  type TextFunction,
  type UIMessages,
} from './locale.js'

export type FormValues = Record<string, unknown>
export type FormErrors = Record<string, string>
export type FormValidationTrigger = 'blur' | 'change' | 'submit'

export type FormErrorAction = {
  label: string
  onAction: () => void
}

export type FormFieldValidator<Value = unknown, Values extends FormValues = FormValues> = (
  value: Value,
  values: Values,
) => string | undefined | Promise<string | undefined>

export type FormValidator<Values extends FormValues = FormValues> = (
  values: Values,
  options: { signal: AbortSignal },
) => FormErrors | undefined | Promise<FormErrors | undefined>

export type StandardSchemaIssue = {
  message: string
  path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>
}

export type FormSchema<Output = unknown> = {
  readonly '~standard': {
    readonly version: 1
    readonly vendor: string
    readonly validate: (
      value: unknown,
    ) =>
      | { readonly value?: Output; readonly issues?: ReadonlyArray<StandardSchemaIssue> }
      | Promise<{ readonly value?: Output; readonly issues?: ReadonlyArray<StandardSchemaIssue> }>
  }
}

/** Recursive dot-path union for typed forms (supports nested objects and arrays up to 4 levels deep). */
type Primitive = string | number | boolean | bigint | symbol | null | undefined | Date | File
type DepthPrev = [never, 0, 1, 2, 3]
export type FormFieldPath<T, D extends number = 3> = [D] extends [never]
  ? string
  : T extends Primitive
    ? never
    : T extends ReadonlyArray<infer U>
      ? `${number}` | (U extends Primitive ? never : `${number}.${FormFieldPath<U, DepthPrev[D]>}`)
      : T extends Record<string, unknown>
        ? {
            [K in Extract<keyof T, string>]:
              | K
              | (NonNullable<T[K]> extends Primitive
                  ? never
                  : `${K}.${FormFieldPath<NonNullable<T[K]>, DepthPrev[D]>}`)
          }[Extract<keyof T, string>]
        : string

/** Resolves the value type at a dot-delimited path in Values. */
export type FormPathValue<T, P extends string> = P extends `${infer Head}.${infer Rest}`
  ? Head extends keyof T
    ? FormPathValue<NonNullable<T[Head]>, Rest>
    : T extends ReadonlyArray<infer U>
      ? FormPathValue<U, Rest>
      : unknown
  : P extends keyof T
    ? T[P]
    : T extends ReadonlyArray<infer U>
      ? P extends `${number}`
        ? U
        : unknown
      : unknown

export type FormSubmitHelpers = {
  /** Stable across retries of the same unchanged payload; changes when values change. */
  idempotencyKey: string
  signal: AbortSignal
  event?: FormEvent<HTMLFormElement>
}

export class FormSubmitError extends Error {
  fieldErrors?: FormErrors
  formError?: string
  errorActions?: Record<string, FormErrorAction>
  constructor(
    message: string,
    options?: {
      fieldErrors?: FormErrors
      formError?: string
      errorActions?: Record<string, FormErrorAction>
    },
  ) {
    super(message || '')
    this.name = 'FormSubmitError'
    this.fieldErrors = options?.fieldErrors
    this.formError = options?.formError
    this.errorActions = options?.errorActions
  }
}

export type FormDraftAdapter = {
  load: (key: string) => unknown | Promise<unknown>
  save: (key: string, payload: unknown) => void | Promise<void>
  remove: (key: string) => void | Promise<void>
}

export type FormDraftOptions = {
  key: string
  storage?: 'local' | 'session'
  /** Optional async/custom storage adapter (e.g. IndexedDB or remote draft API). */
  adapter?: FormDraftAdapter
  debounceMs?: number
  version?: number
  clearOnSuccess?: boolean
}

export type FormRootProps<Values extends FormValues = FormValues> = Omit<
  ComponentPropsWithRef<'form'>,
  'onSubmit' | 'defaultValues'
> & {
  /** Initial values for named fields. */
  defaultValues?: Partial<Values>
  submitting?: boolean
  disabled?: boolean
  validate?: FormValidator<Values>
  schema?: FormSchema
  /** When validation runs for a field that has no error yet. */
  validateOn?: FormValidationTrigger
  /** When a field with an existing error is validated again. */
  reValidateOn?: FormValidationTrigger
  /** Called after validation succeeds. May be async; thrown FormSubmitError maps server errors to fields. */
  onSubmit?: (values: Values, helpers: FormSubmitHelpers) => void | Promise<void>
  onInvalid?: (errors: FormErrors, values: Values) => void
  onValuesChange?: (values: Values) => void
  /** Server-side field errors; a field's error clears when that field is edited. */
  serverErrors?: FormErrors
  /** Optional recovery action buttons mapped by field name (or '_form'). */
  errorActions?: Record<string, FormErrorAction>
  focusOnError?: 'first-field' | 'summary' | 'none'
  showErrorSummary?: boolean
  /** Optional timeout (ms) before an active submit is aborted and reported as timed out. */
  submitTimeoutMs?: number
  /** Persist drafts locally or via an async adapter and restore them on mount. */
  draft?: FormDraftOptions
  /** Guard closing/reloading while the form is dirty. */
  guardUnsavedChanges?: boolean
  /** Factory used for idempotency keys; defaults to crypto.randomUUID when available. */
  idempotencyKey?: () => string
  onDraftRestore?: (values: Values) => void
}

export type FormFieldRenderProps<Value = unknown> = {
  id: string
  name?: string
  value: Value
  error?: string
  errorAction?: FormErrorAction
  invalid: boolean
  required: boolean
  disabled: boolean
  readOnly: boolean
  'aria-describedby'?: string
  'aria-errormessage'?: string
  'aria-invalid'?: true
  'aria-required'?: true
  onChange: (value: Value) => void
  onBlur: () => void
}

export type UseFormFieldRenderProps<Value = unknown> = FormFieldRenderProps<Value> & {
  setRef: (node: HTMLElement | null) => void
}

export type FormFieldProps<Value = unknown, Values extends FormValues = FormValues> = {
  label?: ReactNode
  hint?: string
  error?: string
  errorAction?: FormErrorAction
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  name?: string
  validate?: FormFieldValidator<Value, Values>
  validateOn?: FormValidationTrigger
  /** Re-validate this field whenever any listed dependency field changes (once touched or invalid). */
  deps?: string[]
  className?: string
  children: ReactNode | ((field: FormFieldRenderProps<Value>) => ReactNode)
}

export type FieldArrayItem<Item = unknown> = {
  key: string
  value: Item
  index: number
}

export type FieldArrayRenderProps<Item = unknown> = {
  name: string
  items: Item[]
  /** Stable key-paired entries; prefer `field.key` as React key when reordering or deleting rows. */
  fields: FieldArrayItem<Item>[]
  append: (item?: Item) => void
  remove: (index: number) => void
  move: (from: number, to: number) => void
  error?: string
}

export type FormFieldArrayProps<Item = unknown> = {
  name: string
  label?: ReactNode
  hint?: string
  defaultItem?: Item
  children: (field: FieldArrayRenderProps<Item>) => ReactNode
  className?: string
}

export type FormController<Values extends FormValues = FormValues> = {
  values: Values
  errors: FormErrors
  errorActions: Record<string, FormErrorAction>
  touched: Record<string, boolean>
  submitting: boolean
  disabled: boolean
  submitCount: number
  submitError: string | null
  dirty: boolean
  draftRestored: boolean
  showErrorSummary: boolean
  validateForm: () => Promise<FormErrors>
  validateFields: (names: string[], options?: { focusOnError?: boolean }) => Promise<FormErrors>
  submitForm: (event?: FormEvent<HTMLFormElement>) => Promise<void>
  /** Validate and submit only a specified subset of field paths (e.g. a wizard step or section). */
  submitFields: (
    names: string[],
    handler: (partialValues: Partial<Values>) => void | Promise<void>,
    options?: { focusOnError?: boolean },
  ) => Promise<{ ok: boolean; errors: FormErrors }>
  /** Recover from an optimistic save conflict (e.g. HTTP 409) by merging untouched server fields while preserving dirty edits. */
  resolveSaveConflict: (
    serverValues: Partial<Values>,
    strategy: 'keep-local' | 'accept-server' | 'merge-dirty',
  ) => { mergedValues: Values; preservedDirtyFields: string[] }
  cancelSubmit: () => void
  reset: (nextValues?: Partial<Values>, options?: { clearDraft?: boolean; keepDirtyValues?: boolean }) => void
  discardDraft: () => void
  clearSubmitError: () => void
  getFieldValue: (name: string) => unknown
  getFieldError: (name: string) => string | undefined
  getFieldErrorAction: (name: string) => FormErrorAction | undefined
  getFieldLabel: (name: string) => string
  setFieldValue: (name: string, value: unknown) => void
  setFieldError: (name: string, message?: string, action?: FormErrorAction) => void
  setServerErrors: (
    fieldErrors: Record<string, string | undefined>,
    options?: { focusFirst?: boolean; formMessage?: string },
  ) => void
  setFieldTouched: (name: string) => void
  focusField: (name: string) => boolean
  registerField: (registration: FieldRegistration) => () => void
}

type FieldRegistration = {
  name: string
  label?: string
  validate?: FormFieldValidator
  validateOn?: FormValidationTrigger
  deps?: string[]
  getElement: () => HTMLElement | null
}

type FieldContextValue = {
  field: FormFieldRenderProps
  hintId: string
  errorId: string
  registerDescription: () => () => void
  registerErrorSlot: () => () => void
}

function getPathValue(source: FormValues, name: string): unknown {
  if (Object.prototype.hasOwnProperty.call(source, name)) return source[name]
  return name.split('.').reduce<unknown>((current, key) => {
    if (current === null || current === undefined) return undefined
    if (Array.isArray(current)) return current[Number(key)]
    if (typeof current === 'object') return (current as Record<string, unknown>)[key]
    return undefined
  }, source)
}

function setPathValue(source: FormValues, name: string, value: unknown): FormValues {
  if (Object.prototype.hasOwnProperty.call(source, name)) return { ...source, [name]: value }
  const keys = name.split('.')
  const cloneContainer = (input: unknown, nextKey: string | undefined): Record<string, unknown> | unknown[] => {
    if (Array.isArray(input)) return [...input]
    if (input && typeof input === 'object') return { ...(input as Record<string, unknown>) }
    return nextKey !== undefined && /^\d+$/.test(nextKey) ? [] : {}
  }
  const root = cloneContainer(source, keys[0])
  let cursor: Record<string, unknown> | unknown[] = root
  let sourceCursor: unknown = source
  for (let index = 0; index < keys.length; index += 1) {
    const key = keys[index]!
    const last = index === keys.length - 1
    if (last) {
      if (Array.isArray(cursor)) cursor[Number(key)] = value
      else cursor[key] = value
      break
    }
    const sourceChild =
      sourceCursor && typeof sourceCursor === 'object'
        ? Array.isArray(sourceCursor)
          ? sourceCursor[Number(key)]
          : (sourceCursor as Record<string, unknown>)[key]
        : undefined
    const child = cloneContainer(sourceChild, keys[index + 1])
    if (Array.isArray(cursor)) cursor[Number(key)] = child
    else cursor[key] = child
    cursor = child
    sourceCursor = sourceChild
  }
  return root as FormValues
}

function reindexRecordForRemove<T>(record: Record<string, T>, arrayName: string, removedIndex: number): Record<string, T> {
  const prefix = `${arrayName}.`
  const next: Record<string, T> = {}
  for (const [key, val] of Object.entries(record)) {
    if (!key.startsWith(prefix)) {
      next[key] = val
      continue
    }
    const rest = key.slice(prefix.length)
    const dot = rest.indexOf('.')
    const idxStr = dot === -1 ? rest : rest.slice(0, dot)
    const tail = dot === -1 ? '' : rest.slice(dot)
    const idx = Number(idxStr)
    if (!Number.isInteger(idx)) {
      next[key] = val
      continue
    }
    if (idx === removedIndex) continue
    const nextIdx = idx > removedIndex ? idx - 1 : idx
    next[`${prefix}${nextIdx}${tail}`] = val
  }
  return next
}

function reindexRecordForMove<T>(record: Record<string, T>, arrayName: string, from: number, to: number): Record<string, T> {
  const prefix = `${arrayName}.`
  const next: Record<string, T> = {}
  for (const [key, val] of Object.entries(record)) {
    if (!key.startsWith(prefix)) {
      next[key] = val
      continue
    }
    const rest = key.slice(prefix.length)
    const dot = rest.indexOf('.')
    const idxStr = dot === -1 ? rest : rest.slice(0, dot)
    const tail = dot === -1 ? '' : rest.slice(dot)
    const idx = Number(idxStr)
    if (!Number.isInteger(idx)) {
      next[key] = val
      continue
    }
    let nextIdx = idx
    if (idx === from) nextIdx = to
    else if (from < to && idx > from && idx <= to) nextIdx = idx - 1
    else if (to < from && idx >= to && idx < from) nextIdx = idx + 1
    next[`${prefix}${nextIdx}${tail}`] = val
  }
  return next
}

function schemaIssuesToErrors(issues: ReadonlyArray<StandardSchemaIssue>, translate: TextFunction): FormErrors {
  const result: FormErrors = {}
  for (const issue of issues) {
    const path = (issue.path ?? [])
      .map(segment =>
        typeof segment === 'object' && segment !== null && 'key' in segment
          ? String(segment.key)
          : String(segment),
      )
      .filter(Boolean)
      .join('.')
    const key = path || '_form'
    if (!result[key]) result[key] = issue.message || translate('invalidInput')
  }
  return result
}

function parseDraftPayload(raw: unknown, expectedVersion: number): FormValues | null {
  let parsed = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      return null
    }
  }
  if (!parsed || typeof parsed !== 'object') return null
  const wrapper = parsed as { version?: number; values?: unknown }
  if (wrapper.version !== undefined && wrapper.version !== expectedVersion) return null
  const storedValues = wrapper.values && typeof wrapper.values === 'object' ? wrapper.values : parsed
  return storedValues as FormValues
}

function loadSyncDraftValues<Values extends FormValues>(
  defaultValues: Partial<Values> | undefined,
  draft: FormDraftOptions | undefined,
): { values: FormValues; restored: boolean } {
  const base: FormValues = { ...(defaultValues as FormValues | undefined) }
  if (!draft?.key || draft.adapter || typeof window === 'undefined') return { values: base, restored: false }
  try {
    const storage = draft.storage === 'session' ? window.sessionStorage : window.localStorage
    const raw = storage.getItem(draft.key)
    if (!raw) return { values: base, restored: false }
    const stored = parseDraftPayload(raw, draft.version ?? 1)
    if (!stored) return { values: base, restored: false }
    return { values: { ...base, ...stored }, restored: true }
  } catch {
    return { values: base, restored: false }
  }
}

function getDraftStorage(draft: FormDraftOptions | undefined): Storage | null {
  if (!draft?.key || draft.adapter || typeof window === 'undefined') return null
  try {
    return draft.storage === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

type StoreOptions = {
  defaultValues?: FormValues
  externalSubmitting: boolean
  disabled: boolean
  validate?: FormValidator
  schema?: FormSchema
  validateOn: FormValidationTrigger
  reValidateOn: FormValidationTrigger
  onSubmit?: (values: FormValues, helpers: FormSubmitHelpers) => void | Promise<void>
  onInvalid?: (errors: FormErrors, values: FormValues) => void
  onValuesChange?: (values: FormValues) => void
  serverErrors?: FormErrors
  errorActions?: Record<string, FormErrorAction>
  focusOnError: 'first-field' | 'summary' | 'none'
  showErrorSummary: boolean
  submitTimeoutMs?: number
  draft?: FormDraftOptions
  idempotencyKey?: () => string
  onDraftRestore?: (values: FormValues) => void
}

type ShellSnapshot = {
  submitting: boolean
  disabled: boolean
  statusMessage: string
  dirty: boolean
}

type FieldSnapshot = {
  value: unknown
  error?: string
  errorAction?: FormErrorAction
  touched: boolean
  disabled: boolean
}

type MetaSnapshot = {
  errors: FormErrors
  errorActions: Record<string, FormErrorAction>
  submitting: boolean
  disabled: boolean
  submitCount: number
  submitError: string | null
  dirty: boolean
  draftRestored: boolean
  showErrorSummary: boolean
}

class FormStore {
  values: FormValues
  fieldErrors: FormErrors = {}
  formErrors: FormErrors = {}
  touched: Record<string, boolean> = {}
  dismissedServerErrors: Record<string, string> = {}
  submitErrorActions: Record<string, FormErrorAction> = {}
  internalSubmitting = false
  submitCount = 0
  submitError: string | null = null
  statusMessage = ''
  dirty = false
  private dirtyFields = new Set<string>()
  draftRestored: boolean
  options: StoreOptions
  text: TextFunction = createTranslator('zh-CN')
  formEl: HTMLFormElement | null = null

  setLocale(locale: string, messages: UIMessages) {
    this.text = createTranslator(locale, messages)
  }

  private fields = new Map<string, FieldRegistration>()
  private fieldGenerations = new Map<string, number>()
  private globalGeneration = 0
  private globalAbort: AbortController | null = null
  private submitAbort: AbortController | null = null
  private lastIdempotency: { key: string; fingerprint: string } | null = null
  private draftTimer: ReturnType<typeof setTimeout> | null = null
  private suppressUnmountErrorCleanup = false

  private fieldListeners = new Map<string, Set<() => void>>()
  private metaListeners = new Set<() => void>()
  private shellListeners = new Set<() => void>()
  private allListeners = new Set<() => void>()

  private fieldSnapshots = new Map<string, FieldSnapshot>()
  private metaSnapshot: MetaSnapshot | null = null
  private shellSnapshot: ShellSnapshot | null = null
  private controllerSnapshot: FormController | null = null

  constructor(initialValues: FormValues, draftRestored: boolean, options: StoreOptions) {
    this.values = initialValues
    this.draftRestored = draftRestored
    this.options = options
  }

  syncOptions(next: StoreOptions) {
    const prev = this.options
    this.options = next
    const serverChanged = prev.serverErrors !== next.serverErrors
    const actionsChanged = prev.errorActions !== next.errorActions
    const disabledChanged = prev.disabled !== next.disabled
    const submittingChanged = prev.externalSubmitting !== next.externalSubmitting
    const summaryChanged = prev.showErrorSummary !== next.showErrorSummary

    if (serverChanged || actionsChanged || disabledChanged || submittingChanged || summaryChanged) {
      if (disabledChanged) {
        this.notifyAllFields()
      } else if (serverChanged || actionsChanged) {
        const affected = new Set<string>([
          ...Object.keys(prev.serverErrors ?? {}),
          ...Object.keys(next.serverErrors ?? {}),
          ...Object.keys(prev.errorActions ?? {}),
          ...Object.keys(next.errorActions ?? {}),
        ])
        this.notifyFields(affected)
      }
      this.notifyMeta()
      if (disabledChanged || submittingChanged) this.notifyShell()
      this.notifyAll()
    }
  }

  getActiveServerErrors(): FormErrors {
    const serverErrors = this.options.serverErrors
    if (!serverErrors) return {}
    const active: FormErrors = {}
    for (const [key, value] of Object.entries(serverErrors)) {
      if (value && this.dismissedServerErrors[key] !== value) active[key] = value
    }
    return active
  }

  getMergedErrors(): FormErrors {
    return { ...this.formErrors, ...this.fieldErrors, ...this.getActiveServerErrors() }
  }

  getMergedErrorActions(): Record<string, FormErrorAction> {
    return { ...(this.options.errorActions ?? {}), ...this.submitErrorActions }
  }

  getFieldValue = (name: string): unknown => getPathValue(this.values, name)

  getFieldError = (name: string): string | undefined => {
    const server = this.options.serverErrors?.[name]
    if (server && this.dismissedServerErrors[name] !== server) return server
    return this.fieldErrors[name] ?? this.formErrors[name]
  }

  getFieldErrorAction = (name: string): FormErrorAction | undefined =>
    this.submitErrorActions[name] ?? this.options.errorActions?.[name]

  getFieldLabel = (name: string): string => this.fields.get(name)?.label ?? name

  subscribeField = (name: string, listener: () => void): (() => void) => {
    let set = this.fieldListeners.get(name)
    if (!set) {
      set = new Set()
      this.fieldListeners.set(name, set)
    }
    set.add(listener)
    return () => {
      set?.delete(listener)
      if (set && set.size === 0) this.fieldListeners.delete(name)
    }
  }

  getFieldSnapshot = (name: string): FieldSnapshot => {
    const value = this.getFieldValue(name)
    const error = this.getFieldError(name)
    const errorAction = this.getFieldErrorAction(name)
    const touched = Boolean(this.touched[name])
    const disabled = this.options.disabled
    const cached = this.fieldSnapshots.get(name)
    if (
      cached &&
      Object.is(cached.value, value) &&
      cached.error === error &&
      cached.errorAction === errorAction &&
      cached.touched === touched &&
      cached.disabled === disabled
    ) {
      return cached
    }
    const next: FieldSnapshot = { value, error, errorAction, touched, disabled }
    this.fieldSnapshots.set(name, next)
    return next
  }

  subscribeMeta = (listener: () => void): (() => void) => {
    this.metaListeners.add(listener)
    return () => this.metaListeners.delete(listener)
  }

  getMetaSnapshot = (): MetaSnapshot => {
    if (!this.metaSnapshot) {
      this.metaSnapshot = {
        errors: this.getMergedErrors(),
        errorActions: this.getMergedErrorActions(),
        submitting: this.internalSubmitting || this.options.externalSubmitting,
        disabled: this.options.disabled,
        submitCount: this.submitCount,
        submitError: this.submitError,
        dirty: this.dirty,
        draftRestored: this.draftRestored,
        showErrorSummary: this.options.showErrorSummary,
      }
    }
    return this.metaSnapshot
  }

  subscribeShell = (listener: () => void): (() => void) => {
    this.shellListeners.add(listener)
    return () => this.shellListeners.delete(listener)
  }

  getShellSnapshot = (): ShellSnapshot => {
    const submitting = this.internalSubmitting || this.options.externalSubmitting
    const disabled = this.options.disabled
    const statusMessage = this.statusMessage
    const dirty = this.dirty
    if (
      this.shellSnapshot &&
      this.shellSnapshot.submitting === submitting &&
      this.shellSnapshot.disabled === disabled &&
      this.shellSnapshot.statusMessage === statusMessage &&
      this.shellSnapshot.dirty === dirty
    ) {
      return this.shellSnapshot
    }
    this.shellSnapshot = { submitting, disabled, statusMessage, dirty }
    return this.shellSnapshot
  }

  subscribeAll = (listener: () => void): (() => void) => {
    this.allListeners.add(listener)
    return () => this.allListeners.delete(listener)
  }

  getControllerSnapshot = (): FormController => {
    if (!this.controllerSnapshot) {
      const meta = this.getMetaSnapshot()
      this.controllerSnapshot = {
        values: this.values,
        errors: meta.errors,
        errorActions: meta.errorActions,
        touched: this.touched,
        submitting: meta.submitting,
        disabled: meta.disabled,
        submitCount: meta.submitCount,
        submitError: meta.submitError,
        dirty: meta.dirty,
        draftRestored: meta.draftRestored,
        showErrorSummary: meta.showErrorSummary,
        validateForm: this.validateForm,
        validateFields: this.validateFields,
        submitForm: this.submitForm,
        submitFields: this.submitFields,
        resolveSaveConflict: this.resolveSaveConflict,
        cancelSubmit: this.cancelSubmit,
        reset: this.reset,
        discardDraft: this.discardDraft,
        clearSubmitError: this.clearSubmitError,
        getFieldValue: this.getFieldValue,
        getFieldError: this.getFieldError,
        getFieldErrorAction: this.getFieldErrorAction,
        getFieldLabel: this.getFieldLabel,
        setFieldValue: this.setFieldValue,
        setFieldError: this.setFieldError,
        setServerErrors: this.setServerErrors,
        setFieldTouched: this.setFieldTouched,
        focusField: this.focusField,
        registerField: this.registerField,
      }
    }
    return this.controllerSnapshot
  }

  private notifyFields(names: Iterable<string>) {
    const notified = new Set<string>()
    for (const rawName of names) {
      if (this.fieldListeners.has(rawName) && !notified.has(rawName)) {
        notified.add(rawName)
        this.fieldListeners.get(rawName)?.forEach(fn => fn())
      }
      // Also notify parent/child paths (e.g. members <-> members.0.name)
      for (const subscribed of this.fieldListeners.keys()) {
        if (notified.has(subscribed)) continue
        if (subscribed.startsWith(`${rawName}.`) || rawName.startsWith(`${subscribed}.`)) {
          notified.add(subscribed)
          this.fieldListeners.get(subscribed)?.forEach(fn => fn())
        }
      }
    }
  }

  private notifyAllFields() {
    for (const listeners of this.fieldListeners.values()) {
      listeners.forEach(fn => fn())
    }
  }

  private notifyMeta() {
    this.metaSnapshot = null
    this.controllerSnapshot = null
    this.metaListeners.forEach(fn => fn())
  }

  private notifyShell() {
    this.shellListeners.forEach(fn => fn())
  }

  private notifyAll() {
    this.controllerSnapshot = null
    this.allListeners.forEach(fn => fn())
  }

  private scheduleDraftSave() {
    const draft = this.options.draft
    if (!draft?.key) return
    if (this.draftTimer) clearTimeout(this.draftTimer)
    const debounce = draft.debounceMs ?? 400
    const payload = { version: draft.version ?? 1, values: this.values }
    this.draftTimer = setTimeout(() => {
      this.draftTimer = null
      if (draft.adapter) {
        try {
          void Promise.resolve(draft.adapter.save(draft.key, payload)).catch(() => {
            // Adapter errors should not interrupt form editing.
          })
        } catch {
          // Ignore adapter failure.
        }
        return
      }
      const storage = getDraftStorage(draft)
      if (!storage) return
      try {
        storage.setItem(draft.key, JSON.stringify(payload))
      } catch {
        // Storage may be full or unavailable.
      }
    }, debounce)
  }

  private removeDraft() {
    const draft = this.options.draft
    if (!draft?.key) return
    if (this.draftTimer) {
      clearTimeout(this.draftTimer)
      this.draftTimer = null
    }
    if (draft.adapter) {
      try {
        void Promise.resolve(draft.adapter.remove(draft.key)).catch(() => {})
      } catch {
        // Ignore adapter failure.
      }
      return
    }
    getDraftStorage(draft)?.removeItem(draft.key)
  }

  async loadAsyncDraft() {
    const draft = this.options.draft
    if (!draft?.key || !draft.adapter) return
    try {
      const raw = await draft.adapter.load(draft.key)
      if (this.dirty || !raw) return
      const stored = parseDraftPayload(raw, draft.version ?? 1)
      if (!stored) return
      this.values = { ...(this.options.defaultValues ?? {}), ...stored }
      this.draftRestored = true
      this.notifyAllFields()
      this.notifyMeta()
      this.notifyAll()
      this.options.onDraftRestore?.(this.values)
    } catch {
      // Ignore async draft load failures.
    }
  }

  private applyFieldError(name: string, message?: string, action?: FormErrorAction) {
    const prevMsg = this.fieldErrors[name]
    const prevAction = this.submitErrorActions[name]
    if (prevMsg === message && prevAction === action) return
    const next = { ...this.fieldErrors }
    if (message) next[name] = message
    else delete next[name]
    this.fieldErrors = next

    const nextActions = { ...this.submitErrorActions }
    if (action && message) nextActions[name] = action
    else delete nextActions[name]
    this.submitErrorActions = nextActions

    this.notifyFields([name])
    this.notifyMeta()
    this.notifyAll()
  }

  private runGlobalValidation = async (currentValues: FormValues): Promise<FormErrors> => {
    const { validate, schema } = this.options
    if (!validate && !schema) return {}
    this.globalAbort?.abort()
    const controller = new AbortController()
    this.globalAbort = controller
    const generation = ++this.globalGeneration
    let nextErrors: FormErrors = {}
    if (schema) {
      try {
        const result = await schema['~standard'].validate(currentValues)
        if (result.issues && result.issues.length > 0) {
          nextErrors = { ...nextErrors, ...schemaIssuesToErrors(result.issues, this.text) }
        }
      } catch (error) {
        nextErrors._form = error instanceof Error && error.message ? error.message : this.text('validationFailed')
      }
    }
    if (validate) {
      try {
        const result = await validate(currentValues, { signal: controller.signal })
        if (result) nextErrors = { ...nextErrors, ...result }
      } catch (error) {
        if ((error as { name?: string } | null)?.name !== 'AbortError') {
          nextErrors._form = error instanceof Error && error.message ? error.message : this.text('validationFailed')
        }
      }
    }
    if (generation !== this.globalGeneration) return this.formErrors
    const changed = new Set<string>([...Object.keys(this.formErrors), ...Object.keys(nextErrors)])
    this.formErrors = nextErrors
    this.notifyFields(changed)
    this.notifyMeta()
    this.notifyAll()
    return nextErrors
  }

  private validateFieldName = async (name: string): Promise<string | undefined> => {
    const registration = this.fields.get(name)
    if (!registration?.validate) return this.getFieldError(name)
    const generation = (this.fieldGenerations.get(name) ?? 0) + 1
    this.fieldGenerations.set(name, generation)
    let message: string | undefined
    try {
      const result = await registration.validate(getPathValue(this.values, name), this.values)
      message = typeof result === 'string' && result ? result : undefined
    } catch (error) {
      message = error instanceof Error && error.message ? error.message : this.text('validationRetry')
    }
    if (this.fieldGenerations.get(name) !== generation) return this.getFieldError(name)
    this.applyFieldError(name, message)
    return message
  }

  validateForm = async (): Promise<FormErrors> => {
    const currentValues = this.values
    const fieldResults = await Promise.all(
      Array.from(this.fields.values()).map(async registration => {
        if (!registration.validate) return [registration.name, undefined] as const
        const generation = (this.fieldGenerations.get(registration.name) ?? 0) + 1
        this.fieldGenerations.set(registration.name, generation)
        try {
          const result = await registration.validate(getPathValue(currentValues, registration.name), currentValues)
          if (this.fieldGenerations.get(registration.name) !== generation) {
            return [registration.name, this.fieldErrors[registration.name]] as const
          }
          return [registration.name, typeof result === 'string' && result ? result : undefined] as const
        } catch (error) {
          return [registration.name, error instanceof Error && error.message ? error.message : this.text('validationRetry')] as const
        }
      }),
    )
    const nextFieldErrors: FormErrors = {}
    for (const [name, message] of fieldResults) {
      if (message) nextFieldErrors[name] = message
    }
    const changed = new Set<string>([...Object.keys(this.fieldErrors), ...Object.keys(nextFieldErrors)])
    this.fieldErrors = nextFieldErrors
    this.notifyFields(changed)
    this.notifyMeta()
    this.notifyAll()
    const nextFormErrors = await this.runGlobalValidation(currentValues)
    return { ...nextFormErrors, ...nextFieldErrors }
  }

  validateFields = async (names: string[], options?: { focusOnError?: boolean }): Promise<FormErrors> => {
    const currentValues = this.values
    const nameSet = new Set(names)
    const fieldResults = await Promise.all(
      names.map(async name => {
        const registration = this.fields.get(name)
        if (!registration?.validate) return [name, undefined] as const
        const generation = (this.fieldGenerations.get(name) ?? 0) + 1
        this.fieldGenerations.set(name, generation)
        try {
          const result = await registration.validate(getPathValue(currentValues, name), currentValues)
          if (this.fieldGenerations.get(name) !== generation) return [name, this.fieldErrors[name]] as const
          return [name, typeof result === 'string' && result ? result : undefined] as const
        } catch (error) {
          return [name, error instanceof Error && error.message ? error.message : this.text('validationRetry')] as const
        }
      }),
    )
    const nextFieldErrors = { ...this.fieldErrors }
    for (const [name, message] of fieldResults) {
      if (message) nextFieldErrors[name] = message
      else delete nextFieldErrors[name]
    }
    this.fieldErrors = nextFieldErrors
    this.notifyFields(names)
    this.notifyMeta()
    this.notifyAll()

    const globalErrors = await this.runGlobalValidation(currentValues)
    const activeServer = this.getActiveServerErrors()
    const scopedErrors: FormErrors = {}
    for (const name of nameSet) {
      const msg = activeServer[name] ?? nextFieldErrors[name] ?? globalErrors[name]
      if (msg) scopedErrors[name] = msg
    }
    if (options?.focusOnError !== false && Object.keys(scopedErrors).length > 0) {
      const first = names.find(name => Boolean(scopedErrors[name]))
      if (first) requestAnimationFrame(() => this.focusField(first))
    }
    return scopedErrors
  }

  submitFields = async (
    names: string[],
    handler: (partialValues: Partial<FormValues>) => void | Promise<void>,
    options?: { focusOnError?: boolean },
  ): Promise<{ ok: boolean; errors: FormErrors }> => {
    const errors = await this.validateFields(names, options)
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors }
    }
    let partial: FormValues = {}
    for (const name of names) {
      partial = setPathValue(partial, name, getPathValue(this.values, name))
    }
    this.internalSubmitting = true
    this.notifyMeta()
    this.notifyAll()
    try {
      await handler(partial)
      for (const name of names) {
        this.dirtyFields.delete(name)
      }
      this.dirty = this.dirtyFields.size > 0
      this.submitError = null
      this.notifyFields(names)
      this.notifyMeta()
      this.notifyAll()
      return { ok: true, errors: {} }
    } catch (error) {
      this.submitError = error instanceof Error && error.message ? error.message : this.text('submitFailed')
      this.notifyMeta()
      this.notifyAll()
      return { ok: false, errors: { _form: this.submitError } }
    } finally {
      this.internalSubmitting = false
      this.notifyMeta()
      this.notifyAll()
    }
  }

  resolveSaveConflict = (
    serverValues: Partial<FormValues>,
    strategy: 'keep-local' | 'accept-server' | 'merge-dirty',
  ): { mergedValues: FormValues; preservedDirtyFields: string[] } => {
    const preservedDirtyFields: string[] = []
    if (strategy === 'accept-server') {
      this.values = { ...this.values, ...serverValues }
      this.dirty = false
      this.dirtyFields.clear()
      this.submitError = null
      this.notifyFields(Array.from(this.fields.keys()))
      this.notifyMeta()
      this.notifyAll()
      return { mergedValues: this.values, preservedDirtyFields }
    }
    if (strategy === 'keep-local') {
      this.submitError = null
      this.notifyMeta()
      this.notifyAll()
      return { mergedValues: this.values, preservedDirtyFields: Array.from(this.dirtyFields) }
    }
    let merged: FormValues = { ...this.values, ...serverValues }
    for (const dirtyPath of this.dirtyFields) {
      merged = setPathValue(merged, dirtyPath, getPathValue(this.values, dirtyPath))
      preservedDirtyFields.push(dirtyPath)
    }
    this.values = merged
    this.dirty = preservedDirtyFields.length > 0
    this.submitError = null
    this.notifyFields(Array.from(this.fields.keys()))
    this.notifyMeta()
    this.notifyAll()
    return { mergedValues: this.values, preservedDirtyFields }
  }

  focusField = (name: string): boolean => {
    const registration = this.fields.get(name)
    const container = registration?.getElement() ?? null
    let target: HTMLElement | null = container
    if (container && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(container.tagName)) {
      target = container.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, select, button, [tabindex]')
    }
    if (!target) return false
    target.focus({ preventScroll: false })
    if (typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'center', behavior: 'auto' })
    return true
  }

  private focusAfterFailure(nextErrors: FormErrors) {
    if (this.options.focusOnError === 'none') return
    requestAnimationFrame(() => {
      if (this.options.focusOnError === 'summary') {
        const summary = this.formEl?.querySelector<HTMLElement>('[data-wii-error-summary]')
        if (summary && typeof summary.focus === 'function') {
          summary.focus()
          return
        }
      }
      const names = Object.keys(nextErrors)
      const ordered = Array.from(this.fields.keys()).filter(name => names.includes(name))
      const first = ordered[0] ?? names[0]
      if (first) this.focusField(first)
    })
  }

  cancelSubmit = () => {
    if (!this.internalSubmitting) return
    this.submitAbort?.abort()
    this.submitAbort = null
    this.internalSubmitting = false
    this.statusMessage = this.text('submitCancelled')
    this.notifyMeta()
    this.notifyShell()
    this.notifyAll()
  }

  submitForm = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    if (this.internalSubmitting) return
    this.internalSubmitting = true
    this.submitCount += 1
    this.submitError = null
    this.notifyMeta()
    this.notifyShell()
    this.notifyAll()

    const currentValues = this.values
    const allErrors = await this.validateForm()
    if (Object.keys(allErrors).length > 0) {
      this.internalSubmitting = false
      this.statusMessage = this.text('formNeedsAttention', Object.keys(allErrors).length)
      this.notifyMeta()
      this.notifyShell()
      this.notifyAll()
      this.options.onInvalid?.(allErrors, currentValues)
      this.focusAfterFailure(allErrors)
      return
    }

    const fingerprint = JSON.stringify(currentValues)
    if (!this.lastIdempotency || this.lastIdempotency.fingerprint !== fingerprint) {
      const nextKey =
        this.options.idempotencyKey?.() ??
        (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `form-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      this.lastIdempotency = { key: nextKey, fingerprint }
    }

    const controller = new AbortController()
    this.submitAbort = controller
    let timedOut = false
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null
    const timeoutMs = this.options.submitTimeoutMs
    const timeoutPromise =
      timeoutMs && timeoutMs > 0
        ? new Promise<never>((_, reject) => {
            timeoutTimer = setTimeout(() => {
              timedOut = true
              controller.abort()
              reject(new Error(this.text('submitTimeout')))
            }, timeoutMs)
          })
        : null

    try {
      const submitPromise = Promise.resolve(
        this.options.onSubmit?.(currentValues, {
          idempotencyKey: this.lastIdempotency.key,
          signal: controller.signal,
          event,
        }),
      )
      if (timeoutPromise) {
        await Promise.race([submitPromise, timeoutPromise])
      } else {
        await submitPromise
      }
      if (controller.signal.aborted && !timedOut) return
      this.lastIdempotency = null
      if (this.options.draft?.key && this.options.draft.clearOnSuccess !== false) {
        this.removeDraft()
      }
      this.statusMessage = this.text('formSubmitted')
    } catch (error) {
      if (controller.signal.aborted && !timedOut) return
      let nextErrors: FormErrors = this.getMergedErrors()
      if (error instanceof FormSubmitError) {
        if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
          const changed = new Set<string>([...Object.keys(this.fieldErrors), ...Object.keys(error.fieldErrors)])
          nextErrors = { ...this.fieldErrors, ...error.fieldErrors }
          this.fieldErrors = nextErrors
          if (error.errorActions) {
            this.submitErrorActions = { ...this.submitErrorActions, ...error.errorActions }
          }
          this.notifyFields(changed)
        } else if (error.errorActions) {
          this.submitErrorActions = { ...this.submitErrorActions, ...error.errorActions }
        }
        const message = error.formError ?? error.message
        this.submitError = message || this.text('defaultSubmitError')
        this.statusMessage = this.text('submitFailed', message || this.text('pleaseRetryShort'))
        this.focusAfterFailure(nextErrors)
      } else {
        const message = error instanceof Error && error.message ? error.message : this.text('defaultSubmitError')
        this.submitError = message
        this.statusMessage = this.text('submitFailed', message)
      }
    } finally {
      if (timeoutTimer) clearTimeout(timeoutTimer)
      if (this.submitAbort === controller) this.submitAbort = null
      this.internalSubmitting = false
      this.notifyMeta()
      this.notifyShell()
      this.notifyAll()
    }
  }

  setFieldValue = (name: string, value: unknown) => {
    const previous = this.values
    const next = setPathValue(previous, name, value)
    this.values = next
    const wasDirty = this.dirty
    this.dirty = true
    this.dirtyFields.add(name)
    const serverErr = this.options.serverErrors?.[name]
    let metaChanged = !wasDirty || this.submitError !== null
    if (serverErr && this.dismissedServerErrors[name] !== serverErr) {
      this.dismissedServerErrors = { ...this.dismissedServerErrors, [name]: serverErr }
      metaChanged = true
    }
    this.submitError = null
    this.notifyFields([name])
    if (metaChanged) {
      this.notifyMeta()
      if (!wasDirty) this.notifyShell()
    }
    this.notifyAll()
    this.scheduleDraftSave()
    this.options.onValuesChange?.(next)

    const fieldRegistration = this.fields.get(name)
    const hadFieldError = Boolean(this.fieldErrors[name] ?? this.formErrors[name] ?? serverErr)
    const trigger = this.options.validateOn
    const fieldTrigger = fieldRegistration?.validateOn ?? trigger
    if (fieldTrigger === 'change' || (hadFieldError && this.options.reValidateOn === 'change')) {
      void this.validateFieldName(name)
    }
    const globalRelevant = Boolean(this.options.validate || this.options.schema)
    if (globalRelevant && (trigger === 'change' || (hadFieldError && this.options.reValidateOn === 'change'))) {
      void this.runGlobalValidation(next)
    }
    for (const registration of this.fields.values()) {
      if (!registration.deps?.includes(name) || registration.name === name) continue
      const depHasError = Boolean(this.getFieldError(registration.name))
      if (this.touched[registration.name] || depHasError) {
        void this.validateFieldName(registration.name)
      }
    }
  }

  setFieldTouched = (name: string) => {
    if (!this.touched[name]) {
      this.touched = { ...this.touched, [name]: true }
      this.notifyFields([name])
      this.notifyAll()
    }
    const fieldRegistration = this.fields.get(name)
    const hadError = Boolean(this.getFieldError(name))
    const fieldTrigger = fieldRegistration?.validateOn ?? this.options.validateOn
    if (fieldRegistration?.validate && (fieldTrigger === 'blur' || (hadError && this.options.reValidateOn === 'blur'))) {
      void this.validateFieldName(name)
    }
    if (
      (this.options.validate || this.options.schema) &&
      (this.options.validateOn === 'blur' || (hadError && this.options.reValidateOn === 'blur'))
    ) {
      void this.runGlobalValidation(this.values)
    }
  }

  setFieldError = (name: string, message?: string, action?: FormErrorAction) => {
    this.applyFieldError(name, message, action)
  }

  setServerErrors = (
    fieldErrors: Record<string, string | undefined>,
    options?: { focusFirst?: boolean; formMessage?: string },
  ) => {
    const entries = Object.entries(fieldErrors)
    let firstErrorField: string | undefined
    const nextTouched = { ...this.touched }
    for (const [name, message] of entries) {
      if (message) {
        if (!firstErrorField) firstErrorField = name
        nextTouched[name] = true
      }
      this.applyFieldError(name, message)
    }
    this.touched = nextTouched
    if (options?.formMessage !== undefined) {
      this.submitError = options.formMessage || null
    }
    this.notifyMeta()
    this.notifyAll()
    if (options?.focusFirst && firstErrorField) {
      this.focusField(firstErrorField)
    }
  }

  reindexArrayRemove(arrayName: string, index: number) {
    this.suppressUnmountErrorCleanup = true
    queueMicrotask(() => {
      this.suppressUnmountErrorCleanup = false
    })
    this.fieldErrors = reindexRecordForRemove(this.fieldErrors, arrayName, index)
    this.formErrors = reindexRecordForRemove(this.formErrors, arrayName, index)
    this.touched = reindexRecordForRemove(this.touched, arrayName, index)
    this.dismissedServerErrors = reindexRecordForRemove(this.dismissedServerErrors, arrayName, index)
    this.submitErrorActions = reindexRecordForRemove(this.submitErrorActions, arrayName, index)
    this.notifyFields([arrayName])
    this.notifyMeta()
    this.notifyAll()
  }

  reindexArrayMove(arrayName: string, from: number, to: number) {
    this.suppressUnmountErrorCleanup = true
    queueMicrotask(() => {
      this.suppressUnmountErrorCleanup = false
    })
    this.fieldErrors = reindexRecordForMove(this.fieldErrors, arrayName, from, to)
    this.formErrors = reindexRecordForMove(this.formErrors, arrayName, from, to)
    this.touched = reindexRecordForMove(this.touched, arrayName, from, to)
    this.dismissedServerErrors = reindexRecordForMove(this.dismissedServerErrors, arrayName, from, to)
    this.submitErrorActions = reindexRecordForMove(this.submitErrorActions, arrayName, from, to)
    this.notifyFields([arrayName])
    this.notifyMeta()
    this.notifyAll()
  }

  registerField = (registration: FieldRegistration) => {
    this.fields.set(registration.name, registration)
    return () => {
      if (this.fields.get(registration.name) === registration) {
        this.fields.delete(registration.name)
        if (!this.suppressUnmountErrorCleanup && this.fieldErrors[registration.name]) {
          const next = { ...this.fieldErrors }
          delete next[registration.name]
          this.fieldErrors = next
          this.notifyMeta()
          this.notifyAll()
        }
      }
    }
  }

  clearSubmitError = () => {
    if (this.submitError === null) return
    this.submitError = null
    this.notifyMeta()
    this.notifyAll()
  }

  reset = (nextValues?: FormValues, options?: { clearDraft?: boolean; keepDirtyValues?: boolean }) => {
    const baseValues = nextValues ? { ...nextValues } : { ...(this.options.defaultValues ?? {}) }
    if (options?.keepDirtyValues && this.dirtyFields.size > 0) {
      let merged: FormValues = baseValues
      for (const dirtyPath of this.dirtyFields) {
        merged = setPathValue(merged, dirtyPath, getPathValue(this.values, dirtyPath))
      }
      this.values = merged
      this.dirty = true
    } else {
      this.values = baseValues
      this.dirty = false
      this.dirtyFields.clear()
    }
    for (const fieldName of new Set([...this.fields.keys(), ...this.fieldGenerations.keys()])) {
      this.fieldGenerations.set(fieldName, (this.fieldGenerations.get(fieldName) ?? 0) + 1)
    }
    this.fieldErrors = {}
    this.formErrors = {}
    this.submitErrorActions = {}
    this.touched = {}
    this.submitCount = 0
    this.submitError = null
    this.statusMessage = ''
    this.lastIdempotency = null
    if (options?.clearDraft !== false) {
      this.draftRestored = false
      this.removeDraft()
    }
    this.notifyAllFields()
    this.notifyMeta()
    this.notifyShell()
    this.notifyAll()
  }

  discardDraft = () => {
    this.reset(undefined, { clearDraft: true })
  }

  setFormElement = (node: HTMLFormElement | null) => {
    this.formEl = node
  }

  dispose() {
    this.globalAbort?.abort()
    this.submitAbort?.abort()
    if (this.draftTimer) clearTimeout(this.draftTimer)
  }
}

const FormStoreContext = createContext<FormStore | null>(null)
const FieldContext = createContext<FieldContextValue | null>(null)

function FormRoot<Values extends FormValues = FormValues>({
  defaultValues,
  submitting: externalSubmitting = false,
  disabled = false,
  validate,
  schema,
  validateOn = 'blur',
  reValidateOn = 'change',
  onSubmit,
  onInvalid,
  onValuesChange,
  serverErrors,
  errorActions,
  focusOnError = 'first-field',
  showErrorSummary = true,
  submitTimeoutMs,
  draft,
  guardUnsavedChanges = false,
  idempotencyKey,
  onDraftRestore,
  className,
  children,
  ...props
}: FormRootProps<Values>) {
  const { locale, messages } = useLocale()
  const formRef = useRef<HTMLFormElement | null>(null)
  const [store] = useState(() => {
    const initial = loadSyncDraftValues<Values>(defaultValues, draft)
    return new FormStore(initial.values, initial.restored, {
      defaultValues: defaultValues as FormValues | undefined,
      externalSubmitting,
      disabled,
      validate: validate as FormValidator | undefined,
      schema,
      validateOn,
      reValidateOn,
      onSubmit: onSubmit as StoreOptions['onSubmit'],
      onInvalid: onInvalid as StoreOptions['onInvalid'],
      onValuesChange: onValuesChange as StoreOptions['onValuesChange'],
      serverErrors,
      errorActions,
      focusOnError,
      showErrorSummary,
      submitTimeoutMs,
      draft,
      idempotencyKey,
      onDraftRestore: onDraftRestore as StoreOptions['onDraftRestore'],
    })
  })

  store.setLocale(locale, messages)

  useLayoutEffect(() => {
    store.setFormElement(formRef.current)
    store.syncOptions({
      defaultValues: defaultValues as FormValues | undefined,
      externalSubmitting,
      disabled,
      validate: validate as FormValidator | undefined,
      schema,
      validateOn,
      reValidateOn,
      onSubmit: onSubmit as StoreOptions['onSubmit'],
      onInvalid: onInvalid as StoreOptions['onInvalid'],
      onValuesChange: onValuesChange as StoreOptions['onValuesChange'],
      serverErrors,
      errorActions,
      focusOnError,
      showErrorSummary,
      submitTimeoutMs,
      draft,
      idempotencyKey,
      onDraftRestore: onDraftRestore as StoreOptions['onDraftRestore'],
    })
  })

  const shell = useSyncExternalStore(store.subscribeShell, store.getShellSnapshot, store.getShellSnapshot)

  useEffect(() => {
    if (store.draftRestored) {
      store.options.onDraftRestore?.(store.values)
    } else if (draft?.adapter) {
      void store.loadAsyncDraft()
    }
    // Only run on mount for initial draft restoration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store])

  useEffect(() => {
    if (!guardUnsavedChanges || !shell.dirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [guardUnsavedChanges, shell.dirty])

  useEffect(() => () => store.dispose(), [store])

  return (
    <FormStoreContext.Provider value={store}>
      <form
        {...props}
        ref={formRef}
        noValidate
        aria-busy={shell.submitting || undefined}
        data-wii-form=""
        data-submitting={shell.submitting ? '' : undefined}
        data-disabled={shell.disabled ? '' : undefined}
        className={cn('wii-form', className)}
        onSubmit={event => void store.submitForm(event)}
      >
        <span className="wii-form-status wii-sr-only" role="status" aria-live="polite">{shell.statusMessage}</span>
        {children}
      </form>
    </FormStoreContext.Provider>
  )
}

export function useFormState<Values extends FormValues = FormValues>(): FormController<Values> {
  const store = useContext(FormStoreContext)
  if (!store) throw new Error('useFormState must be used inside Form.Root')
  return useSyncExternalStore(
    store.subscribeAll,
    store.getControllerSnapshot,
    store.getControllerSnapshot,
  ) as FormController<Values>
}

/** Fine-grained selector subscription; re-renders only when the selected value changes (Object.is). */
export function useFormSelector<Selected, Values extends FormValues = FormValues>(
  selector: (controller: FormController<Values>) => Selected,
): Selected {
  const store = useContext(FormStoreContext)
  if (!store) throw new Error('useFormSelector must be used inside Form.Root')
  const selectorRef = useRef(selector)
  useLayoutEffect(() => {
    selectorRef.current = selector
  })
  const getSnapshot = useCallback(
    () => selectorRef.current(store.getControllerSnapshot() as FormController<Values>),
    [store],
  )
  return useSyncExternalStore(store.subscribeAll, getSnapshot, getSnapshot)
}

export function useField<Value = unknown>(): FormFieldRenderProps<Value> {
  const context = useContext(FieldContext)
  if (!context) throw new Error('useField must be used inside Form.Field')
  return context.field as FormFieldRenderProps<Value>
}

export function useFormField<Value = unknown, Values extends FormValues = FormValues>(
  name: string,
  options?: { validate?: FormFieldValidator<Value, Values>; validateOn?: FormValidationTrigger; deps?: string[] },
): UseFormFieldRenderProps<Value> {
  const store = useContext(FormStoreContext)
  if (!store) throw new Error('useFormField must be used inside Form.Root')
  const id = useId()
  const elementRef = useRef<HTMLElement | null>(null)
  const metaRef = useRef({
    validate: options?.validate as FormFieldValidator | undefined,
    validateOn: options?.validateOn,
    deps: options?.deps,
  })
  useLayoutEffect(() => {
    metaRef.current = {
      validate: options?.validate as FormFieldValidator | undefined,
      validateOn: options?.validateOn,
      deps: options?.deps,
    }
  })
  useLayoutEffect(() => {
    const registration: FieldRegistration = {
      name,
      get validate() {
        return metaRef.current.validate
      },
      get validateOn() {
        return metaRef.current.validateOn
      },
      get deps() {
        return metaRef.current.deps
      },
      getElement: () => elementRef.current,
    }
    return store.registerField(registration)
  }, [name, store])

  const subscribe = useCallback((listener: () => void) => store.subscribeField(name, listener), [store, name])
  const getSnapshot = useCallback(() => store.getFieldSnapshot(name), [store, name])
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const handleChange = useCallback((value: Value) => store.setFieldValue(name, value), [store, name])
  const handleBlur = useCallback(() => store.setFieldTouched(name), [store, name])
  const setRef = useCallback((node: HTMLElement | null) => {
    elementRef.current = node
  }, [])
  const invalid = Boolean(snap.error)
  return {
    id,
    name,
    value: snap.value as Value,
    error: snap.error,
    errorAction: snap.errorAction,
    invalid,
    required: false,
    disabled: snap.disabled,
    readOnly: false,
    'aria-invalid': invalid ? true : undefined,
    onChange: handleChange,
    onBlur: handleBlur,
    setRef,
  }
}

const EMPTY_FIELD_SNAP: FieldSnapshot = {
  value: undefined,
  error: undefined,
  errorAction: undefined,
  touched: false,
  disabled: false,
}

const NOOP_SUBSCRIBE = () => () => {}

function FormField<Value = unknown, Values extends FormValues = FormValues>({
  label,
  hint,
  error: manualError,
  errorAction: manualErrorAction,
  required = false,
  disabled: fieldDisabled,
  readOnly = false,
  name,
  validate,
  validateOn,
  deps,
  className,
  children,
}: FormFieldProps<Value, Values>) {
  const text = useText()
  const store = useContext(FormStoreContext)
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [hasDescriptionSlot, setHasDescriptionSlot] = useState(false)
  const [hasErrorSlot, setHasErrorSlot] = useState(false)

  const subscribe = useCallback(
    (listener: () => void) => {
      if (!store || !name) return NOOP_SUBSCRIBE()
      return store.subscribeField(name, listener)
    },
    [store, name],
  )
  const getSnapshot = useCallback(
    () => (store && name ? store.getFieldSnapshot(name) : EMPTY_FIELD_SNAP),
    [store, name],
  )
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const registrationMetaRef = useRef({
    label: typeof label === 'string' ? label : undefined,
    validate: validate as FormFieldValidator | undefined,
    validateOn,
    deps,
  })
  useLayoutEffect(() => {
    registrationMetaRef.current = {
      label: typeof label === 'string' ? label : undefined,
      validate: validate as FormFieldValidator | undefined,
      validateOn,
      deps,
    }
  })

  useLayoutEffect(() => {
    if (!name || !store) return
    const registration: FieldRegistration = {
      name,
      get label() {
        return registrationMetaRef.current.label
      },
      get validate() {
        return registrationMetaRef.current.validate
      },
      get validateOn() {
        return registrationMetaRef.current.validateOn
      },
      get deps() {
        return registrationMetaRef.current.deps
      },
      getElement: () => containerRef.current,
    }
    return store.registerField(registration)
  }, [name, store])

  const handleChange = useCallback(
    (value: Value) => {
      if (!name || !store) return
      store.setFieldValue(name, value)
    },
    [store, name],
  )

  const handleBlur = useCallback(() => {
    if (!name || !store) return
    store.setFieldTouched(name)
  }, [store, name])

  const registerDescription = useCallback(() => {
    setHasDescriptionSlot(true)
    return () => setHasDescriptionSlot(false)
  }, [])

  const registerErrorSlot = useCallback(() => {
    setHasErrorSlot(true)
    return () => setHasErrorSlot(false)
  }, [])

  const error = snap.error ?? manualError
  const errorAction = snap.errorAction ?? manualErrorAction
  const hasHint = Boolean(hint) || hasDescriptionSlot
  const describedBy = [hasHint && !error ? hintId : undefined, error ? errorId : undefined].filter(Boolean).join(' ') || undefined
  const controlDisabled = fieldDisabled ?? (store ? snap.disabled : false)
  const invalid = Boolean(error)

  const field = useMemo<FormFieldRenderProps<Value>>(() => ({
    id,
    name,
    value: snap.value as Value,
    error,
    ...(errorAction ? { errorAction } : {}),
    invalid,
    required,
    disabled: controlDisabled,
    readOnly,
    'aria-describedby': describedBy,
    'aria-errormessage': error ? errorId : undefined,
    'aria-invalid': invalid ? true : undefined,
    'aria-required': required ? true : undefined,
    onChange: handleChange,
    onBlur: handleBlur,
  }), [id, name, snap.value, error, errorAction, invalid, required, controlDisabled, readOnly, describedBy, errorId, handleChange, handleBlur])

  const contextValue = useMemo<FieldContextValue>(() => ({
    field: field as FormFieldRenderProps,
    hintId,
    errorId,
    registerDescription,
    registerErrorSlot,
  }), [field, hintId, errorId, registerDescription, registerErrorSlot])

  return (
    <FieldContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        className={cn('wii-form-field', className)}
        data-wii-form-field=""
        data-invalid={error ? '' : undefined}
      >
        {label !== undefined && (
          <label className="wii-form-label" htmlFor={id}>
            {label}
            {required && (
              <>
                <span className="wii-form-required" aria-hidden="true"> *</span>
                <span className="wii-sr-only">{text('requiredSuffix')}</span>
              </>
            )}
          </label>
        )}
        {typeof children === 'function' ? children(field) : children}
        {hint && !error && !hasDescriptionSlot && (
          <p id={hintId} className="wii-form-hint">{hint}</p>
        )}
        {error && !hasErrorSlot && (
          <p id={errorId} className="wii-form-error" data-wii-form-error="" role={!name ? 'alert' : undefined}>
            <span>{error}</span>
            {errorAction && (
              <button type="button" className="wii-form-error-action" onClick={errorAction.onAction}>
                {errorAction.label}
              </button>
            )}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  )
}

export type FormLabelProps = ComponentPropsWithRef<'label'>

function FormLabel({ children, className, htmlFor, ...props }: FormLabelProps) {
  const text = useText()
  const ctx = useContext(FieldContext)
  return (
    <label {...props} htmlFor={htmlFor ?? ctx?.field.id} className={cn('wii-form-label', className)}>
      {children}
      {ctx?.field.required && (
        <>
          <span className="wii-form-required" aria-hidden="true"> *</span>
          <span className="wii-sr-only">{text('requiredSuffix')}</span>
        </>
      )}
    </label>
  )
}

export type FormDescriptionProps = ComponentPropsWithRef<'p'>

function FormDescription({ children, className, id, ...props }: FormDescriptionProps) {
  const ctx = useContext(FieldContext)
  useLayoutEffect(() => ctx?.registerDescription(), [ctx])
  if (ctx?.field.error) return null
  return (
    <p {...props} id={id ?? ctx?.hintId} className={cn('wii-form-hint', className)}>
      {children}
    </p>
  )
}

export type FormErrorProps = ComponentPropsWithRef<'p'>

function FormError({ children, className, id, role, ...props }: FormErrorProps) {
  const ctx = useContext(FieldContext)
  useLayoutEffect(() => ctx?.registerErrorSlot(), [ctx])
  const content = children ?? ctx?.field.error
  const action = ctx?.field.errorAction
  if (!content) return null
  return (
    <p
      {...props}
      id={id ?? ctx?.errorId}
      className={cn('wii-form-error', className)}
      data-wii-form-error=""
      role={role ?? (!ctx?.field.name ? 'alert' : undefined)}
    >
      <span>{content}</span>
      {action && (
        <button type="button" className="wii-form-error-action" onClick={action.onAction}>
          {action.label}
        </button>
      )}
    </p>
  )
}

export type FormControlProps = {
  /** Override whether Form.Control binds `checked` + `onCheckedChange` vs `value` + `onValueChange`. */
  valueProp?: 'value' | 'checked'
  children: ReactElement<Record<string, unknown>>
}

function isBooleanControlElement(child: ReactElement<Record<string, unknown>>): boolean {
  if (typeof child.type === 'string') {
    return child.type === 'input' && child.props.type === 'checkbox'
  }
  const displayName = (child.type as { displayName?: string; name?: string }).displayName ?? (child.type as { name?: string }).name
  return displayName === 'Checkbox' || displayName === 'Switch'
}

function FormControl({ valueProp, children }: FormControlProps) {
  const ctx = useContext(FieldContext)
  if (!ctx || !isValidElement<Record<string, unknown>>(children)) return children
  const { field } = ctx
  const childProps = children.props
  const isIntrinsic = typeof children.type === 'string'
  const isBoolean = valueProp === 'checked' || (valueProp === undefined && isBooleanControlElement(children))

  const nextProps: Record<string, unknown> = {
    id: childProps.id ?? field.id,
    name: childProps.name ?? field.name,
    required: childProps.required ?? (field.required || undefined),
    disabled: childProps.disabled ?? (field.disabled || undefined),
    readOnly: childProps.readOnly ?? (field.readOnly || undefined),
    'aria-describedby': childProps['aria-describedby'] ?? field['aria-describedby'],
    'aria-errormessage': childProps['aria-errormessage'] ?? field['aria-errormessage'],
    'aria-invalid': childProps['aria-invalid'] ?? field['aria-invalid'],
    'aria-required': childProps['aria-required'] ?? field['aria-required'],
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (typeof childProps.onBlur === 'function') (childProps.onBlur as (e: FocusEvent<HTMLElement>) => void)(event)
      field.onBlur()
    },
  }

  if (!isIntrinsic) {
    nextProps.invalid = childProps.invalid ?? field.invalid
  }

  if (field.name) {
    if (isBoolean) {
      if (childProps.checked === undefined) nextProps.checked = Boolean(field.value)
      if (isIntrinsic) {
        nextProps.onChange = (event: { target: { checked: boolean } }) => {
          if (typeof childProps.onChange === 'function') (childProps.onChange as (e: unknown) => void)(event)
          field.onChange(event.target.checked)
        }
      } else {
        nextProps.onCheckedChange = (checked: boolean) => {
          if (typeof childProps.onCheckedChange === 'function') (childProps.onCheckedChange as (v: boolean) => void)(checked)
          field.onChange(checked)
        }
      }
    } else if (isIntrinsic) {
      if (childProps.value === undefined) nextProps.value = String(field.value ?? '')
      nextProps.onChange = (event: { target: { value: string } }) => {
        if (typeof childProps.onChange === 'function') (childProps.onChange as (e: unknown) => void)(event)
        field.onChange(event.target.value)
      }
    } else {
      if (childProps.value === undefined && field.value !== undefined) {
        nextProps.value = field.value
      }
      nextProps.onValueChange = (nextValue: unknown) => {
        if (typeof childProps.onValueChange === 'function') (childProps.onValueChange as (v: unknown) => void)(nextValue)
        field.onChange(nextValue)
      }
    }
  }

  return cloneElement(children, nextProps)
}

let fieldArrayKeySeq = 0

function FormFieldArray<Item = unknown>({
  name,
  label,
  hint,
  defaultItem = {} as Item,
  children,
  className,
}: FormFieldArrayProps<Item>) {
  const store = useContext(FormStoreContext)
  if (!store) throw new Error('Form.FieldArray must be used inside Form.Root')
  const errorId = `${useId()}-error`
  const subscribe = useCallback((listener: () => void) => store.subscribeField(name, listener), [store, name])
  const getSnapshot = useCallback(() => store.getFieldSnapshot(name), [store, name])
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const items = useMemo<Item[]>(() => (Array.isArray(snap.value) ? (snap.value as Item[]) : []), [snap.value])

  const [keys, setKeys] = useState<string[]>(() =>
    items.map((_, index) => `${name}-item-${index}`),
  )

  const resolvedKeys = useMemo(() => {
    if (keys.length === items.length) return keys
    if (keys.length > items.length) return keys.slice(0, items.length)
    const extra: string[] = []
    for (let i = keys.length; i < items.length; i += 1) {
      extra.push(`${name}-item-extra-${i}`)
    }
    return [...keys, ...extra]
  }, [keys, items.length, name])

  const append = useCallback(
    (item?: Item) => {
      const nextKey = `${name}-k-${++fieldArrayKeySeq}`
      setKeys(prev => [...prev.slice(0, items.length), nextKey])
      store.setFieldValue(name, [...items, item ?? defaultItem])
    },
    [items, defaultItem, name, store],
  )

  const remove = useCallback(
    (index: number) => {
      if (index < 0 || index >= items.length) return
      setKeys(prev => prev.filter((_, i) => i !== index))
      store.reindexArrayRemove(name, index)
      store.setFieldValue(name, items.filter((_, current) => current !== index))
    },
    [items, name, store],
  )

  const move = useCallback(
    (from: number, to: number) => {
      if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return
      setKeys(prev => {
        const base = prev.length === items.length ? [...prev] : resolvedKeys.slice()
        const [movedKey] = base.splice(from, 1)
        if (movedKey !== undefined) base.splice(to, 0, movedKey)
        return base
      })
      const next = [...items]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved!)
      store.reindexArrayMove(name, from, to)
      store.setFieldValue(name, next)
    },
    [items, name, resolvedKeys, store],
  )

  const fields = useMemo<FieldArrayItem<Item>[]>(
    () => items.map((value, index) => ({ key: resolvedKeys[index] ?? `${name}-${index}`, value, index })),
    [items, resolvedKeys, name],
  )

  const error = snap.error
  const field: FieldArrayRenderProps<Item> = {
    name,
    items,
    fields,
    append,
    remove,
    move,
    error,
  }
  return (
    <div className={cn('wii-form-field', 'wii-form-field-array', className)} data-wii-form-field="" data-invalid={error ? '' : undefined}>
      {label !== undefined && <div className="wii-form-label">{label}</div>}
      {children(field)}
      {hint && !error && <p className="wii-form-hint">{hint}</p>}
      {error && <p id={errorId} className="wii-form-error" data-wii-form-error="">{error}</p>}
    </div>
  )
}

export type FormErrorSummaryProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'title'> & { title?: ReactNode }

function FormErrorSummary({ title, className, ...props }: FormErrorSummaryProps) {
  const text = useText()
  const store = useContext(FormStoreContext)
  if (!store) throw new Error('Form.ErrorSummary must be used inside Form.Root')
  const meta = useSyncExternalStore(store.subscribeMeta, store.getMetaSnapshot, store.getMetaSnapshot)
  const entries = useMemo(
    () =>
      Object.keys(meta.errors).map(name => ({
        name,
        label: name === '_form' ? text('formLabel') : store.getFieldLabel(name),
        message: meta.errors[name]!,
        action: meta.errorActions[name],
      })),
    [meta.errors, meta.errorActions, store, text],
  )
  if (!meta.showErrorSummary || !meta.submitCount || entries.length === 0) return null
  return (
    <div
      {...props}
      role="alert"
      tabIndex={-1}
      data-wii-error-summary=""
      className={cn('wii-form-error-summary', className)}
    >
      <p className="wii-form-error-summary-title">{title ?? text('checkFields', entries.length)}</p>
      <ul>
        {entries.map(entry => (
          <li key={entry.name}>
            {entry.name === '_form' ? (
              <span>{entry.message}</span>
            ) : (
              <button type="button" onClick={() => store.focusField(entry.name)}>
                <strong>{entry.label}</strong>
                <span>{entry.message}</span>
              </button>
            )}
            {entry.action && (
              <button type="button" className="wii-form-error-action" onClick={entry.action.onAction}>
                {entry.action.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export type FormActionsProps = ComponentPropsWithRef<'div'> & { align?: 'start' | 'end' | 'between' }

function FormActions({ align = 'end', className, ...props }: FormActionsProps) {
  return <div {...props} data-align={align} className={cn('wii-form-actions', className)} />
}

const EMPTY_META_SNAP: MetaSnapshot = {
  errors: {},
  errorActions: {},
  submitting: false,
  disabled: false,
  submitCount: 0,
  submitError: null,
  dirty: false,
  draftRestored: false,
  showErrorSummary: true,
}

function FormSubmit({ loading, variant = 'primary', disabled, ...props }: ButtonProps) {
  const store = useContext(FormStoreContext)
  const subscribe = useCallback(
    (listener: () => void) => (store ? store.subscribeMeta(listener) : NOOP_SUBSCRIBE()),
    [store],
  )
  const getSnapshot = useCallback(
    () => (store ? store.getMetaSnapshot() : EMPTY_META_SNAP),
    [store],
  )
  const meta = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const busy = loading ?? (store ? meta.submitting : false)
  return (
    <Button
      {...props}
      type="submit"
      variant={variant}
      loading={busy}
      disabled={Boolean(disabled) || Boolean(store && meta.disabled)}
    />
  )
}

/** Creates a strongly typed facade over Form.* and hooks for a specific Values shape. */
export function createForm<Values extends FormValues>() {
  type TypedFieldProps<P extends FormFieldPath<Values>> = Omit<
    FormFieldProps<FormPathValue<Values, P>, Values>,
    'name'
  > & { name: P }

  type TypedFieldArrayProps<P extends FormFieldPath<Values>> = Omit<
    FormFieldArrayProps<
      FormPathValue<Values, P> extends ReadonlyArray<infer U> ? U : unknown
    >,
    'name'
  > & { name: P }

  return {
    Root: FormRoot as (props: FormRootProps<Values>) => ReactElement,
    Field: FormField as <P extends FormFieldPath<Values>>(props: TypedFieldProps<P>) => ReactElement,
    FieldArray: FormFieldArray as <P extends FormFieldPath<Values>>(props: TypedFieldArrayProps<P>) => ReactElement,
    Label: FormLabel,
    Control: FormControl,
    Description: FormDescription,
    Error: FormError,
    ErrorSummary: FormErrorSummary,
    Actions: FormActions,
    Submit: FormSubmit,
    useFormState: () => useFormState<Values>(),
    useFormSelector: <Selected,>(selector: (controller: FormController<Values>) => Selected) =>
      useFormSelector<Selected, Values>(selector),
    useFormField: <P extends FormFieldPath<Values>>(
      name: P,
      options?: {
        validate?: FormFieldValidator<FormPathValue<Values, P>, Values>
        validateOn?: FormValidationTrigger
        deps?: FormFieldPath<Values>[]
      },
    ) => useFormField<FormPathValue<Values, P>, Values>(name, options),
  }
}

export const Form = {
  Root: FormRoot,
  Field: FormField,
  Label: FormLabel,
  Control: FormControl,
  Description: FormDescription,
  Error: FormError,
  FieldArray: FormFieldArray,
  ErrorSummary: FormErrorSummary,
  Actions: FormActions,
  Submit: FormSubmit,
}
