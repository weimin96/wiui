import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export type UIOptions = {
  theme: 'system' | 'light' | 'dark'
  density: 'default' | 'compact' | 'comfortable'
  motion: 'system' | 'reduced'
}

const Scope = createContext<UIOptions>({
  theme: 'system',
  density: 'default',
  motion: 'system',
})

export function useUIOptions(): UIOptions {
  return useContext(Scope)
}

export type UIProviderProps = Partial<UIOptions> & {
  children: ReactNode
}

export function UIProvider({ children, ...options }: UIProviderProps) {
  const parent = useContext(Scope)
  const {
    theme = parent.theme,
    density = parent.density,
    motion = parent.motion,
  } = options

  return (
    <Scope.Provider value={{ theme, density, motion }}>
      <div
        data-wii=""
        data-wii-theme={theme}
        data-wii-density={density}
        data-wii-motion={motion}
      >
        {children}
      </div>
    </Scope.Provider>
  )
}

export type UIPortalProps = {
  target?: Element | null
  children: ReactNode
}

export function UIPortal({ target, children }: UIPortalProps) {
  const host = target ?? (typeof document !== 'undefined' ? document.body : null)
  if (!host) return null
  return createPortal(<UIProvider>{children}</UIProvider>, host)
}
