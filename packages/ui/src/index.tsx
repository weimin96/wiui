import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type Options = {
  theme: 'system' | 'light' | 'dark'
  density: 'default' | 'compact' | 'comfortable'
  motion: 'system' | 'reduced'
}
const Scope = createContext<Options>({ theme: 'system', density: 'default', motion: 'system' })

export function UIProvider({ children, ...options }: Partial<Options> & { children: ReactNode }) {
  const parent = useContext(Scope)
  const { theme = parent.theme, density = parent.density, motion = parent.motion } = options
  return (
    <Scope.Provider value={{ theme, density, motion }}>
      <div data-wii="" data-wii-theme={theme} data-wii-density={density} data-wii-motion={motion}>
        {children}
      </div>
    </Scope.Provider>
  )
}

export function UIPortal({ target, children }: { target: Element; children: ReactNode }) {
  return createPortal(<UIProvider>{children}</UIProvider>, target)
}
