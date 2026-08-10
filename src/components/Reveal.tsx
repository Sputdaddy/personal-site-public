import type { ReactNode } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { dur, ease } from '@/lib/motion'

/**
 * The general scroll-into-view entrance: a short rise and fade, once.
 *
 * `once: true` is the point — a block that re-animates every time it crosses
 * the viewport turns a page into a fidget. The `-12%` margin trips the reveal
 * slightly before the block's edge clears the fold, so content is already
 * settled by the time the reader reaches it.
 *
 * Under reduced motion the wrapper is a plain element, so the children are
 * visible on first paint with no transform and no observer attached.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: dur.md, ease: ease.out, delay }}
    >
      {children}
    </m.div>
  )
}
