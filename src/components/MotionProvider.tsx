import { useLayoutEffect } from 'react'
import type { ReactNode } from 'react'
import { LazyMotion, domAnimation, useReducedMotion } from 'motion/react'
import { MotionModeContext } from '@/lib/motion-mode'

/**
 * Loads motion's DOM animation features lazily and publishes the visitor's
 * reduced-motion preference two ways: as `data-motion` on `<html>` (the CSS
 * hook, and the observable contract asserted in Verification) and as
 * `MotionModeContext` (the JS hook, read via `useMotionMode`).
 *
 * `strict` declares the lazy-feature contract to Motion itself. ESLint also
 * bans `motion.*` and `framer-motion` imports because Motion's development
 * invariant is environment-gated and is not a reliable browser-build guard.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  // `useReducedMotion` reports `null` until the media query resolves; treat
  // that as "not reduced" so the first paint is the full experience.
  const reduced = useReducedMotion() ?? false

  // Layout effect, not a passive one: the attribute must already be on
  // `<html>` when the browser paints, or the first frame animates against a
  // preference the visitor explicitly set. Re-runs when the preference flips.
  useLayoutEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'
  }, [reduced])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionModeContext.Provider value={reduced}>{children}</MotionModeContext.Provider>
    </LazyMotion>
  )
}
