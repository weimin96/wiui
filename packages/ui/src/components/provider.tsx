import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  createLocaleValue,
  getDefaultDirection,
  LocaleContext,
  resolveLocaleMessages,
  type UIMessages,
} from './locale.js'
import {
  documentOverlays,
  scopedOverlays,
  defaultOverlayManager,
  type OverlayManager,
} from './overlay-stack.js'

export type UIPreset = 'clean' | 'studio' | 'expressive' | 'touch'
export type UIDirection = 'ltr' | 'rtl'
export type UIContrast = 'system' | 'more'

export type UIOptions = {
  theme: 'system' | 'light' | 'dark'
  density: 'default' | 'compact' | 'comfortable'
  motion: 'system' | 'reduced'
  preset: UIPreset
  locale: string
  dir: UIDirection
  contrast: UIContrast
}

const ModalAncestors = createContext<readonly string[]>([])

const Scope = createContext<UIOptions>({
  theme: 'system',
  density: 'default',
  motion: 'system',
  preset: 'clean',
  locale: 'zh-CN',
  dir: 'ltr',
  contrast: 'system',
})

const PortalContainerContext = createContext<Element | null>(null)
const OverlayManagerContext = createContext<OverlayManager>(defaultOverlayManager)

export function useUIOptions(): UIOptions {
  return useContext(Scope)
}

export function useOverlayManager(target?: Element | null): OverlayManager {
  const manager = useContext(OverlayManagerContext)
  const container = useContext(PortalContainerContext)
  const parentDoc = container?.ownerDocument ?? (typeof document !== 'undefined' ? document : undefined)
  const owner = target && target.ownerDocument !== parentDoc ? documentOverlays(target.ownerDocument) : manager
  const ancestors = useContext(ModalAncestors)
  return useMemo(() => ancestors.length ? {
    ...owner,
    pushOverlay: (id: string) => owner.pushOverlay(id, ancestors),
  } : owner, [owner, ancestors])
}

export type UIProviderProps = Partial<UIOptions> & {
  messages?: Partial<UIMessages>
  portalContainer?: Element | null
  /** Isolate overlay & scroll-lock state for multi-root, iframe, or Shadow DOM hosts. */
  isolatedOverlays?: boolean
  children: ReactNode
}

export function UIProvider({
  children,
  messages,
  portalContainer,
  isolatedOverlays = false,
  ...options
}: UIProviderProps) {
  const parent = useContext(Scope)
  const modalAncestors = useContext(ModalAncestors)
  const inherited = useContext(LocaleContext)
  const parentPortal = useContext(PortalContainerContext)
  const parentOverlayManager = useContext(OverlayManagerContext)

  const theme = options.theme ?? parent.theme
  const density = options.density ?? parent.density
  const motion = options.motion ?? parent.motion
  const preset = options.preset ?? parent.preset
  const contrast = options.contrast ?? parent.contrast
  const locale = options.locale ?? inherited.locale
  const dir = options.dir ?? (options.locale ? getDefaultDirection(options.locale) : inherited.dir)

  const localeValue = useMemo(
    () =>
      createLocaleValue(
        locale,
        dir,
        inherited.locale === locale
          ? { ...inherited.messages, ...messages }
          : resolveLocaleMessages(locale, messages),
      ),
    [locale, dir, messages, inherited],
  )

  const resolvedPortal = portalContainer !== undefined ? portalContainer : parentPortal
  const doc = resolvedPortal?.ownerDocument
  const manager = doc === parentPortal?.ownerDocument
    ? parentOverlayManager
    : doc ? documentOverlays(doc) : defaultOverlayManager
  const overlayManager = useMemo(
    () => isolatedOverlays ? scopedOverlays(manager) : manager,
    [isolatedOverlays, manager],
  )

  return (
    <Scope.Provider value={{ theme, density, motion, preset, locale, dir, contrast }}>
      <LocaleContext.Provider value={localeValue}>
        <OverlayManagerContext.Provider value={overlayManager}>
          <PortalContainerContext.Provider value={resolvedPortal}>
            <div
              data-wii=""
              data-wii-modal-owner={modalAncestors.at(-1)}
              data-wii-theme={theme}
              data-wii-density={density}
              data-wii-motion={motion}
              data-wii-preset={preset}
              data-wii-contrast={contrast}
              lang={locale}
              dir={dir}
            >
              {children}
            </div>
          </PortalContainerContext.Provider>
        </OverlayManagerContext.Provider>
      </LocaleContext.Provider>
    </Scope.Provider>
  )
}

export function ModalPortal({ id, children, target }: UIPortalProps & { id: string }) {
  const parents = useContext(ModalAncestors)
  const path = useMemo(() => [...parents, id], [parents, id])
  return (
    <ModalAncestors.Provider value={path}>
      <UIPortal target={target}>{children}</UIPortal>
    </ModalAncestors.Provider>
  )
}

export type UIPortalProps = {
  target?: Element | null
  children: ReactNode
}

export function UIPortal({ target, children }: UIPortalProps) {
  const scopedTarget = useContext(PortalContainerContext)
  const host = target ?? scopedTarget ?? (typeof document !== 'undefined' ? document.body : null)
  if (!host) return null
  return createPortal(<UIProvider portalContainer={target ?? scopedTarget}>{children}</UIProvider>, host)
}
