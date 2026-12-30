import { useUIOptions } from './provider.js'

/** Shared preference check for components that coordinate JS-driven motion. */
export function useReducedMotion(): boolean {
  const { motion } = useUIOptions()
  if (motion === 'reduced') return true
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
