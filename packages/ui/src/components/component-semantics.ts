export interface ComponentSemanticAction {
  id: string
  label: string
  requiresApproval?: boolean
  execute: (args?: Record<string, unknown>) => unknown | Promise<unknown>
}

export interface ComponentSemanticDescriptor {
  instanceId: string
  component: string
  label: string
  getState: () => Record<string, unknown>
  actions: ComponentSemanticAction[]
}

export interface ComponentSemanticsRegistry {
  register: (descriptor: ComponentSemanticDescriptor) => () => void
  snapshot: () => Array<{
    instanceId: string
    component: string
    label: string
    state: Record<string, unknown>
    actions: Array<{ id: string; label: string; requiresApproval: boolean }>
  }>
  invoke: (
    instanceId: string,
    actionId: string,
    args?: Record<string, unknown>,
    opts?: { approved?: boolean },
  ) => Promise<{ ok: boolean; status: 'executed' | 'awaiting_approval' | 'not_found'; result?: unknown }>
}

/**
 * Host-controlled semantic registry enabling AI agents to inspect component state and invoke
 * explicitly declared, permissioned actions without fragile DOM scraping.
 */
export function createComponentSemanticsRegistry(): ComponentSemanticsRegistry {
  const entries = new Map<string, ComponentSemanticDescriptor>()

  return {
    register(descriptor) {
      entries.set(descriptor.instanceId, descriptor)
      return () => {
        entries.delete(descriptor.instanceId)
      }
    },
    snapshot() {
      return Array.from(entries.values()).map(d => ({
        instanceId: d.instanceId,
        component: d.component,
        label: d.label,
        state: d.getState(),
        actions: d.actions.map(a => ({
          id: a.id,
          label: a.label,
          requiresApproval: Boolean(a.requiresApproval),
        })),
      }))
    },
    async invoke(instanceId, actionId, args, opts) {
      const desc = entries.get(instanceId)
      const action = desc?.actions.find(a => a.id === actionId)
      if (!desc || !action) {
        return { ok: false, status: 'not_found' }
      }
      if (action.requiresApproval && !opts?.approved) {
        return { ok: false, status: 'awaiting_approval' }
      }
      const result = await action.execute(args)
      return { ok: true, status: 'executed', result }
    },
  }
}
