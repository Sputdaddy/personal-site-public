import type { ReactNode } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { dur, ease, frameEdgeDelay } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * The four hairlines, in draw order. Each origin is the corner the previous
 * edge finished at, so the stroke reads as one continuous line travelling
 * clockwise from the top-left rather than four rules fading in together.
 *
 * They are separate 1px elements instead of a `border` because a border cannot
 * be scaled from a corner: animating `border-width` would thicken the line,
 * and animating a pseudo-element's `clip-path` cannot be composited.
 */
const edges = [
  { line: 'inset-x-0 top-0 h-px origin-left', from: { scaleX: 0 }, to: { scaleX: 1 } },
  { line: 'inset-y-0 right-0 w-px origin-top', from: { scaleY: 0 }, to: { scaleY: 1 } },
  { line: 'inset-x-0 bottom-0 h-px origin-right', from: { scaleX: 0 }, to: { scaleX: 1 } },
  { line: 'inset-y-0 left-0 w-px origin-bottom', from: { scaleY: 0 }, to: { scaleY: 1 } },
]

const edgeBase = 'pointer-events-none absolute bg-rule'

/**
 * The recurring motif: a 1px rule inset around the whole window, drawn in from
 * the corner on mount, annotated with the window's two-digit index at the top
 * right.
 *
 * The index is the same `nn` the page's `Eyebrow` prints, so the frame
 * annotation and the content label can never disagree. The window *name* is
 * never repeated here — one label, one place.
 *
 * The annotation straddles the top rule on a `--paper` field, the way a
 * drawing's callout interrupts its own border. That keeps it clear of page
 * content at every width instead of relying on the page to leave a corner
 * empty, and it survives the `offset` placement, which reaches column 12.
 *
 * Both the rules and the annotation are decoration over content that already
 * carries the same information, so both are hidden from assistive technology.
 *
 * The frame draws on its own box and imposes no spacing: `Shell` supplies the
 * gutter that keeps content off the rules, and the page supplies its own
 * vertical rhythm.
 */
export function WindowFrame({ index, children }: { index: number; children: ReactNode }) {
  const reduced = useReducedMotion()

  return (
    <div className="relative">
      {edges.map((edge, i) =>
        reduced ? (
          <span key={edge.line} aria-hidden className={cn(edgeBase, edge.line)} />
        ) : (
          <m.span
            key={edge.line}
            aria-hidden
            className={cn(edgeBase, edge.line)}
            initial={edge.from}
            animate={edge.to}
            transition={{ duration: dur.lg, ease: ease.out, delay: i * frameEdgeDelay }}
          />
        ),
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute right-[var(--gutter)] top-0 -translate-y-1/2 bg-paper px-2 font-mono text-meta text-ash"
      >
        {String(index).padStart(2, '0')}
      </span>
      {children}
    </div>
  )
}
