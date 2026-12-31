import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Button } from './button.js'
import { IconButton } from './icon-button.js'
import { Progress } from './feedback.js'
import { cn } from './cn.js'
import { useText } from './locale.js'
import { UIPortal } from './provider.js'

export type TaskStatus = 'running' | 'success' | 'error' | 'interrupted'

export type TaskRunContext = {
  signal: AbortSignal
  progress: (value: number, stage?: string) => void
}

export type TaskDefinition = {
  id?: string
  title: string
  description?: string
  run: (ctx: TaskRunContext) => Promise<void> | void
  resume?: (ctx: TaskRunContext) => Promise<void> | void
}

export type TaskRecord = {
  id: string
  title: string
  description?: string
  status: TaskStatus
  progress?: number
  stage?: string
  error?: string
  updatedAt: number
}

export type TaskController = {
  start: (definition: TaskDefinition) => string
  cancel: (id: string) => void
  retry: (id: string) => void
  resume: (id: string) => void
  dismiss: (id: string) => void
  tasks: TaskRecord[]
}

export type TaskNotificationsProviderProps = {
  children: ReactNode
  storageKey?: string
  maxVisible?: number
  successDuration?: number
  onResume?: (task: TaskRecord) => Promise<void> | void
}

const TaskContext = createContext<TaskController | null>(null)

export function useTaskNotifications(): TaskController {
  const ctx = useContext(TaskContext)
  if (!ctx) throw new Error('useTaskNotifications must be used inside TaskNotifications.Provider')
  return ctx
}

const STORAGE_VERSION = 1

type StoredTasks = {
  version: number
  tasks: TaskRecord[]
}

function isTaskRecord(raw: unknown): raw is TaskRecord {
  if (!raw || typeof raw !== 'object') return false
  const value = raw as Partial<TaskRecord>
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    (value.status === 'running' ||
      value.status === 'success' ||
      value.status === 'error' ||
      value.status === 'interrupted') &&
    typeof value.updatedAt === 'number'
  )
}

function readStoredTasks(key?: string): TaskRecord[] {
  if (!key || typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Partial<StoredTasks>
    if (parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.tasks)) return []
    return parsed.tasks
      .filter(isTaskRecord)
      .map(task => (task.status === 'running' ? { ...task, status: 'interrupted' as const } : task))
      .filter(task => task.status === 'error' || task.status === 'interrupted')
      .slice(-6)
  } catch {
    return []
  }
}

function writeStoredTasks(key: string | undefined, tasks: TaskRecord[]) {
  if (!key || typeof localStorage === 'undefined') return
  try {
    const persistable = tasks
      .filter(task => task.status !== 'success')
      .map(task => (task.status === 'running' ? { ...task, updatedAt: Date.now() } : task))
    const payload: StoredTasks = { version: STORAGE_VERSION, tasks: persistable }
    localStorage.setItem(key, JSON.stringify(payload))
  } catch {
    // Storage may be unavailable (private mode / quota); in-memory recovery still works.
  }
}

function TaskGlyph({ status }: { status: TaskStatus }) {
  const line = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <span className="wii-task-notify-icon" data-status={status} aria-hidden="true">
      {status === 'running' && (
        <svg viewBox="0 0 16 16" {...line} className="wii-task-notify-spin">
          <circle cx="8" cy="8" r="5" strokeOpacity="0.25" />
          <path d="M13 8a5 5 0 0 0-5-5" />
        </svg>
      )}
      {status === 'success' && (
        <svg viewBox="0 0 16 16" {...line}><path d="m3.4 8.3 2.9 2.9 6-6.3" /></svg>
      )}
      {status === 'error' && (
        <svg viewBox="0 0 16 16" {...line}><path d="M8 4v4.4" /><path d="M8 11.6h.01" /></svg>
      )}
      {status === 'interrupted' && (
        <svg viewBox="0 0 16 16" {...line}><path d="M4.2 4v8M11.8 4v8" /></svg>
      )}
    </span>
  )
}

function TaskNotificationsProvider({
  children,
  storageKey,
  maxVisible = 4,
  successDuration = 3600,
  onResume,
}: TaskNotificationsProviderProps) {
  const text = useText()
  const [initial] = useState<TaskRecord[]>(() => readStoredTasks(storageKey))
  const [tasks, setTasks] = useState<TaskRecord[]>(initial)
  const [announcement, setAnnouncement] = useState(() => {
    const interrupted = initial.filter(task => task.status === 'interrupted').length
    return interrupted > 0 ? text('interruptedTasks', interrupted) : ''
  })
  const tasksRef = useRef(tasks)
  const defsRef = useRef<Map<string, TaskDefinition>>(new Map())
  const controllersRef = useRef<Map<string, AbortController>>(new Map())
  const removeTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const seqRef = useRef(0)
  const onResumeRef = useRef(onResume)

  useEffect(() => {
    tasksRef.current = tasks
  }, [tasks])

  useEffect(() => {
    onResumeRef.current = onResume
  }, [onResume])

  useEffect(() => {
    writeStoredTasks(storageKey, tasks)
  }, [storageKey, tasks])

  useEffect(
    () => () => {
      for (const controller of controllersRef.current.values()) controller.abort()
      controllersRef.current.clear()
      for (const timer of removeTimersRef.current.values()) clearTimeout(timer)
      removeTimersRef.current.clear()
    },
    [],
  )

  const clearRemoveTimer = useCallback((id: string) => {
    const timer = removeTimersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      removeTimersRef.current.delete(id)
    }
  }, [])

  const removeTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id))
    defsRef.current.delete(id)
  }, [])

  const patchTask = useCallback((id: string, updater: (task: TaskRecord) => TaskRecord) => {
    setTasks(prev => prev.map(task => (task.id === id ? updater(task) : task)))
  }, [])

  const runTask = useCallback(
    async (id: string, definition: TaskDefinition, mode: 'run' | 'resume') => {
      const previousController = controllersRef.current.get(id)
      if (previousController) previousController.abort()
      clearRemoveTimer(id)
      const controller = new AbortController()
      controllersRef.current.set(id, controller)
      const startedAt = Date.now()
      setTasks(prev => {
        const existing = prev.find(task => task.id === id)
        if (existing) {
          return prev.map(task =>
            task.id === id
              ? {
                  ...task,
                  title: definition.title,
                  description: definition.description ?? task.description,
                  status: 'running',
                  progress: undefined,
                  stage: undefined,
                  error: undefined,
                  updatedAt: startedAt,
                }
              : task,
          )
        }
        const next: TaskRecord = {
          id,
          title: definition.title,
          description: definition.description,
          status: 'running',
          updatedAt: startedAt,
        }
        return [...prev, next]
      })

      const ctx: TaskRunContext = {
        signal: controller.signal,
        progress: (value, stage) => {
          if (controller.signal.aborted || controllersRef.current.get(id) !== controller) return
          const safe = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : undefined
          patchTask(id, task => ({
            ...task,
            status: 'running',
            progress: safe,
            stage: stage ?? task.stage,
            updatedAt: Date.now(),
          }))
        },
      }

      try {
        const runner = mode === 'resume' && definition.resume ? definition.resume : definition.run
        await runner(ctx)
        if (controller.signal.aborted || controllersRef.current.get(id) !== controller) return
        controllersRef.current.delete(id)
        patchTask(id, task => ({
          ...task,
          status: 'success',
          progress: 100,
          stage: undefined,
          error: undefined,
          updatedAt: Date.now(),
        }))
        setAnnouncement(text('taskCompletedAnnouncement', definition.title))
        if (successDuration > 0 && Number.isFinite(successDuration)) {
          const timer = setTimeout(() => {
            removeTimersRef.current.delete(id)
            removeTask(id)
          }, successDuration)
          removeTimersRef.current.set(id, timer)
        }
      } catch (error) {
        if (controller.signal.aborted || controllersRef.current.get(id) !== controller) return
        controllersRef.current.delete(id)
        const message = error instanceof Error ? error.message : String(error)
        patchTask(id, task => ({
          ...task,
          status: 'error',
          error: message || text('taskFailed'),
          updatedAt: Date.now(),
        }))
        setAnnouncement(text('taskFailedAnnouncement', definition.title))
      }
    },
    [clearRemoveTimer, patchTask, removeTask, successDuration, text],
  )

  const start = useCallback(
    (definition: TaskDefinition): string => {
      const id =
        definition.id ??
        `wii-task-${Date.now().toString(36)}-${(seqRef.current += 1).toString(36)}`
      defsRef.current.set(id, definition)
      void runTask(id, definition, 'run')
      return id
    },
    [runTask],
  )

  const cancel = useCallback(
    (id: string) => {
      const controller = controllersRef.current.get(id)
      if (controller) {
        controller.abort()
        controllersRef.current.delete(id)
      }
      clearRemoveTimer(id)
      removeTask(id)
      setAnnouncement(text('taskCancelledAnnouncement'))
    },
    [clearRemoveTimer, removeTask, text],
  )

  const rerun = useCallback(
    (id: string, mode: 'retry' | 'resume') => {
      const task = tasksRef.current.find(item => item.id === id)
      if (!task) return
      const registered = defsRef.current.get(id)
      if (registered) {
        void runTask(id, registered, mode === 'resume' ? 'resume' : 'run')
        return
      }
      const handler = onResumeRef.current
      if (!handler) {
        patchTask(id, item => ({
          ...item,
          status: 'error',
          error: text('missingResume'),
          updatedAt: Date.now(),
        }))
        return
      }
      const recovered: TaskDefinition = {
        id,
        title: task.title,
        description: task.description,
        run: async ctx => {
          await handler(task)
          if (!ctx.signal.aborted) ctx.progress(100)
        },
      }
      defsRef.current.set(id, recovered)
      void runTask(id, recovered, 'run')
    },
    [patchTask, runTask, text],
  )

  const retry = useCallback((id: string) => rerun(id, 'retry'), [rerun])
  const resume = useCallback((id: string) => rerun(id, 'resume'), [rerun])

  const dismiss = useCallback(
    (id: string) => {
      const controller = controllersRef.current.get(id)
      if (controller) {
        controller.abort()
        controllersRef.current.delete(id)
      }
      clearRemoveTimer(id)
      removeTask(id)
    },
    [clearRemoveTimer, removeTask],
  )

  const controller = useMemo<TaskController>(
    () => ({ start, cancel, retry, resume, dismiss, tasks }),
    [start, cancel, retry, resume, dismiss, tasks],
  )

  const visibleTasks = tasks.slice(-maxVisible)

  return (
    <TaskContext.Provider value={controller}>
      {children}
      <UIPortal>
        <section className="wii-task-notifications" data-wii-task-notifications="" aria-label={text('taskNotifications')}>
          <span className="wii-sr-only" role="status" aria-live="polite">
            {announcement}
          </span>
          {visibleTasks.map(task => {
            const terminal = task.status !== 'running'
            const showProgress = task.status === 'running'
            return (
              <article
                key={task.id}
                className={cn('wii-task-notify-card')}
                data-wii-task-notify={task.id}
                data-status={task.status}
                role={task.status === 'error' || task.status === 'interrupted' ? 'alert' : 'status'}
                aria-label={task.title}
              >
                <TaskGlyph status={task.status} />
                <div className="wii-task-notify-body">
                  <div className="wii-task-notify-title-row">
                    <strong className="wii-task-notify-title">{task.title}</strong>
                    <span className="wii-task-notify-status">
                      {task.status === 'running'
                        ? typeof task.progress === 'number'
                          ? `${Math.round(task.progress)}%`
                          : text('statusInProgress')
                        : task.status === 'success'
                          ? text('statusCompleted')
                          : task.status === 'error'
                            ? text('statusFailed')
                            : text('statusInterrupted')}
                    </span>
                  </div>
                  {task.description && <p className="wii-task-notify-desc">{task.description}</p>}
                  {showProgress && (
                    <Progress
                      value={task.progress}
                      label={text('taskProgress', task.title)}
                      className="wii-task-notify-progress"
                    />
                  )}
                  {task.stage && <p className="wii-task-notify-stage">{task.stage}</p>}
                  {task.status === 'error' && task.error && (
                    <p className="wii-task-notify-error">{task.error}</p>
                  )}
                  {task.status === 'interrupted' && (
                    <p className="wii-task-notify-stage">{text('taskLeftPage')}</p>
                  )}
                  <div className="wii-task-notify-actions">
                    {task.status === 'running' && (
                      <Button size="xs" variant="ghost" onClick={() => cancel(task.id)}>
                        {text('cancel')}
                      </Button>
                    )}
                    {task.status === 'error' && (
                      <Button size="xs" variant="primary" onClick={() => retry(task.id)}>
                        {text('retry')}
                      </Button>
                    )}
                    {task.status === 'interrupted' && (
                      <Button size="xs" variant="primary" onClick={() => resume(task.id)}>
                        {text('continueTask')}
                      </Button>
                    )}
                    {terminal && (
                      <IconButton
                        size="xs"
                        variant="ghost"
                        aria-label={text('closeTask', task.title)}
                        onClick={() => dismiss(task.id)}
                      >
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                          <path d="M4 4l8 8M12 4l-8 8" />
                        </svg>
                      </IconButton>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      </UIPortal>
    </TaskContext.Provider>
  )
}

export const TaskNotifications = {
  Provider: TaskNotificationsProvider,
}
