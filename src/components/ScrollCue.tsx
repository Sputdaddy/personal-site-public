import { useSyncExternalStore } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { dur, ease, scrollCueLoop } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** Scroll depth, in px, past which the invitation has plainly been accepted. */
const CUE_SPENT_AT = 120

/**
 * `useSyncExternalStore` compares these two by identity, so they live at module
 * scope. It is also the reason the cue is correct on mount: a `useState` seeded
 * at zero would show a scroll invitation to a visitor who arrived mid-page.
 */
function subscribeToScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}

function readScrollSpent() {
  return window.scrollY > CUE_SPENT_AT
}

/**
 * Ref3's closing device: a letterspaced `SCROLL` above a hairline tick that
 * draws itself downward, over and over, until the visitor takes the hint.
 *
 * Decorative by construction, so it is hidden from assistive technology: it
 * restates the scrollbar, and a screen reader announcing "SCROLL" on every page
 * would be noise, not information.
 *
 * Under reduced motion the tick stops looping but stays at full height — the
 * mark is the content, the loop is the decoration — and the cue's disappearance
 * past `CUE_SPENT_AT` switches instead of fading.
 */
export function ScrollCue({ className }: { className?: string }) {
  const reduced = useReducedMotion() ?? false
  const spent = useSyncExternalStore(subscribeToScroll, readScrollSpent)
  const opacity = spent ? 0 : 1

  return (
    <m.div
      aria-hidden="true"
      data-slot="scroll-cue"
      className={cn('flex flex-col items-start gap-3', className)}
      initial={false}
      style={reduced ? { opacity } : undefined}
      animate={reduced ? undefined : { opacity }}
      transition={{ duration: dur.sm, ease: ease.out }}
    >
      <span className="font-mono text-eyebrow uppercase tracking-eyebrow text-ash">SCROLL</span>
      <m.span
        data-slot="scroll-cue-tick"
        className="block h-7 w-px origin-top bg-rule"
        animate={reduced ? undefined : { scaleY: [0, 1] }}
        transition={{ duration: scrollCueLoop, ease: ease.inOut, repeat: Infinity }}
      />
    </m.div>
  )
}
