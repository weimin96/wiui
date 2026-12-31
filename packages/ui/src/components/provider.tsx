import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  getDefaultDirection,
  LocaleContext,
  resolveLocaleMessages,
  type UIMessages,
} from './locale.js'
import {
  createOverlayManager,
  defaultOverlayManager,
  type OverlayManager,
} from './overlay-stack.js'

export type UIPreset = 'clean' | 'studio' | 'expressive' | 'touch'
export type UIDirection = 'ltr' | 'rtl'

export type UIOptions = {
  theme: 'system' | 'light' | 'dark'
  density: 'default' | 'compact' | 'comfortable'
  motion: 'system' | 'reduced'
  preset: UIPreset
  locale: string
  dir: UIDirection
}

const Scope = createContext<UIOptions>({
  theme: 'system',
  density: 'default',
  motion: 'system',
  preset: 'clean',
  locale: 'zh-CN',
  dir: 'ltr',
})

const PortalContainerContext = createContext<Element | null>(null)
const OverlayManagerContext = createContext<OverlayManager>(defaultOverlayManager)

export function useUIOptions(): UIOptions {
  return useContext(Scope)
}

export function useOverlayManager(): OverlayManager {
  return useContext(OverlayManagerContext)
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
  const parentPortal = useContext(PortalContainerContext)
  const parentOverlayManager = useContext(OverlayManagerContext)

  const theme = options.theme ?? parent.theme
  const density = options.density ?? parent.density
  const motion = options.motion ?? parent.motion
  const preset = options.preset ?? parent.preset
  const locale = options.locale ?? parent.locale
  const dir = options.dir ?? (options.locale ? getDefaultDirection(options.locale) : parent.dir)

  const localeValue = useMemo(
    () => ({
      locale,
      dir,
      messages: resolveLocaleMessages(locale, messages),
    }),
    [locale, dir, messages],
  )

  const overlayManager = useMemo(
    () => (isolatedOverlays ? createOverlayManager() : parentOverlayManager),
    [isolatedOverlays, parentOverlayManager],
  )

  const resolvedPortal = portalContainer !== undefined ? portalContainer : parentPortal

  return (
    <Scope.Provider value={{ theme, density, motion, preset, locale, dir }}>
      <LocaleContext.Provider value={localeValue}>
        <OverlayManagerContext.Provider value={overlayManager}>
          <PortalContainerContext.Provider value={resolvedPortal}>
            <div
              data-wii=""
              data-wii-theme={theme}
              data-wii-density={density}
              data-wii-motion={motion}
              data-wii-preset={preset}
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

export type UIPortalProps = {
  target?: Element | null
  children: ReactNode
}

export function UIPortal({ target, children }: UIPortalProps) {
  const scopedTarget = useContext(PortalContainerContext)
  const host = target ?? scopedTarget ?? (typeof document !== 'undefined' ? document.body : null)
  if (!host) return null
  return createPortal(<UIProvider>{children}</UIProvider>, host)
}
