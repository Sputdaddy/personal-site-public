import { createContext, useContext } from 'react'

/**
 * Reduced-motion state, broadcast by `MotionProvider`.
 *
 * `true` means the visitor has asked for reduced motion. The default is
 * `false` so a component rendered outside the provider animates normally
 * rather than silently degrading.
 *
 * Lives apart from `MotionProvider.tsx` so that file exports only a component
 * and stays Fast Refresh clean.
 */
export const MotionModeContext = createContext<boolean>(false)

/**
 * Read the reduced-motion preference.
 *
 * Animated components use this to render their final, static state — they
 * never drop the behavior itself, only the movement.
 *
 * A one-line wrapper on purpose: this name, not `MotionModeContext`, is the
 * boundary the plan fixes, so the context object stays free to change.
 */
export function useMotionMode(): boolean {
  return useContext(MotionModeContext)
}
