/**
 * Multi-step form state machine and versioned draft schema migration utilities.
 */

export type MultiStepDefinition<StepId extends string = string, Values = Record<string, unknown>> = {
  id: StepId
  title: string
  /** Optional predicate; when false, the step is skipped dynamically during navigation. */
  when?: (values: Values) => boolean
}

export type MultiStepState<StepId extends string = string> = {
  currentStep: StepId
  currentIndex: number
  visibleSteps: StepId[]
  completedSteps: StepId[]
  canGoBack: boolean
  canGoNext: boolean
  /** Completion progress in [0, 1]. */
  progress: number
}

export type MultiStepFlowOptions<StepId extends string = string, Values = Record<string, unknown>> = {
  steps: ReadonlyArray<MultiStepDefinition<StepId, Values>>
  initialStep?: StepId
  /** Return a non-empty error map (or false) to block advancing past the current step. */
  validateStep?: (
    stepId: StepId,
    values: Values,
  ) => Record<string, string> | boolean | void | Promise<Record<string, string> | boolean | void>
}

export type MultiStepAdvanceResult = {
  ok: boolean
  errors?: Record<string, string>
}

export type MultiStepFlow<StepId extends string = string, Values = Record<string, unknown>> = {
  getState(values?: Values): MultiStepState<StepId>
  next(values: Values): Promise<MultiStepAdvanceResult>
  back(values?: Values): boolean
  goTo(stepId: StepId, values?: Values): boolean
  reset(): void
}

export function createMultiStepFlow<
  StepId extends string = string,
  Values = Record<string, unknown>,
>(options: MultiStepFlowOptions<StepId, Values>): MultiStepFlow<StepId, Values> {
  if (options.steps.length === 0) {
    throw new Error('createMultiStepFlow requires at least one step')
  }
  const initial = options.initialStep ?? options.steps[0]!.id
  let currentStep: StepId = initial
  const completed = new Set<StepId>()

  const getVisibleSteps = (values?: Values): StepId[] => {
    const visible = options.steps
      .filter(s => (s.when && values !== undefined ? s.when(values) : true))
      .map(s => s.id)
    return visible.length > 0 ? visible : [options.steps[0]!.id]
  }

  const getState = (values?: Values): MultiStepState<StepId> => {
    const visibleSteps = getVisibleSteps(values)
    let idx = visibleSteps.indexOf(currentStep)
    if (idx === -1) {
      idx = 0
      currentStep = visibleSteps[0]!
    }
    const completedVisible = visibleSteps.filter(id => completed.has(id))
    return {
      currentStep,
      currentIndex: idx,
      visibleSteps,
      completedSteps: completedVisible,
      canGoBack: idx > 0,
      canGoNext: idx < visibleSteps.length - 1,
      progress: visibleSteps.length === 0 ? 1 : completedVisible.length / visibleSteps.length,
    }
  }

  return {
    getState,

    async next(values) {
      const state = getState(values)
      if (options.validateStep) {
        const res = await options.validateStep(state.currentStep, values)
        if (res === false) return { ok: false }
        if (res && typeof res === 'object' && Object.keys(res).length > 0) {
          return { ok: false, errors: res }
        }
      }
      completed.add(state.currentStep)
      const refreshed = getVisibleSteps(values)
      const curIdx = refreshed.indexOf(state.currentStep)
      if (curIdx >= 0 && curIdx + 1 < refreshed.length) {
        currentStep = refreshed[curIdx + 1]!
      }
      return { ok: true }
    },

    back(values) {
      const state = getState(values)
      if (!state.canGoBack) return false
      currentStep = state.visibleSteps[state.currentIndex - 1]!
      return true
    },

    goTo(stepId, values) {
      const visible = getVisibleSteps(values)
      if (!visible.includes(stepId)) return false
      currentStep = stepId
      return true
    },

    reset() {
      currentStep = initial
      completed.clear()
    },
  }
}

export type VersionedFormDraft<Data = unknown> = {
  schemaVersion: number
  savedAt?: number
  data: Data
}

export type MigrateFormDraftOptions<Target> = {
  targetVersion: number
  /** Map from source version `v` to a migrator producing version `v + 1` data. */
  migrations: Record<number, (data: unknown) => unknown>
  /** Fallback data returned if draft is corrupt or missing a migration step. */
  fallback?: Target
}

export type MigrateFormDraftResult<Target> = {
  ok: boolean
  migrated: boolean
  fromVersion: number
  toVersion: number
  data: Target
}

/**
 * Safely migrates a persisted form draft across schema versions (`v -> v+1 -> ... -> targetVersion`).
 */
export function migrateFormDraft<Target>(
  rawDraft: unknown,
  options: MigrateFormDraftOptions<Target>,
): MigrateFormDraftResult<Target> {
  const { targetVersion, migrations, fallback } = options
  let version = 0
  let data: unknown = rawDraft

  if (
    rawDraft &&
    typeof rawDraft === 'object' &&
    'schemaVersion' in rawDraft &&
    typeof (rawDraft as Record<string, unknown>).schemaVersion === 'number' &&
    'data' in rawDraft
  ) {
    version = (rawDraft as VersionedFormDraft).schemaVersion
    data = (rawDraft as VersionedFormDraft).data
  } else if (rawDraft === null || rawDraft === undefined || typeof rawDraft !== 'object') {
    return {
      ok: false,
      migrated: false,
      fromVersion: 0,
      toVersion: targetVersion,
      data: (fallback ?? {}) as Target,
    }
  }

  const fromVersion = version
  if (version > targetVersion) {
    return {
      ok: false,
      migrated: false,
      fromVersion,
      toVersion: targetVersion,
      data: (fallback ?? data) as Target,
    }
  }

  let migrated = false
  try {
    while (version < targetVersion) {
      const step = migrations[version]
      if (!step) {
        return {
          ok: false,
          migrated,
          fromVersion,
          toVersion: targetVersion,
          data: (fallback ?? {}) as Target,
        }
      }
      data = step(data)
      version += 1
      migrated = true
    }
    return {
      ok: true,
      migrated,
      fromVersion,
      toVersion: targetVersion,
      data: data as Target,
    }
  } catch {
    return {
      ok: false,
      migrated: false,
      fromVersion,
      toVersion: targetVersion,
      data: (fallback ?? {}) as Target,
    }
  }
}
