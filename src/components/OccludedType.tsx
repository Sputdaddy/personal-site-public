import { useRef } from 'react'
import type { ElementType, ReactNode } from 'react'
import { m, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { RevealText } from '@/components/RevealText'
import { MD, useMediaQuery } from '@/lib/media-query'
import { cn } from '@/lib/utils'

/**
 * Travel, in px, across one full pass of the block through the viewport. The
 * gap between the two rates is the depth cue: the foreground outruns the type
 * by more than twice, which is what the eye reads as "nearer".
 */
const TYPE_TRAVEL = -40
const FOREGROUND_TRAVEL = -96

/** Widths at `md`+. They sum past 100%, and that difference is the occlusion. */
const TYPE_WIDTH = 'md:w-[78%]'
const FOREGROUND_WIDTH = 'md:w-[30%]'

/**
 * The depth device, taken from Ref1 and rebuilt without photography: display
 * type in the back plane, a solid slab in front of its lower-right corner, and
 * two scroll rates between them. Overlap and parallax are the depth — this
 * palette has no gradients and no imagery to fake it with.
 *
 * The caller supplies the foreground as `children` (on `/` it is the ink `NOW`
 * column); with no children there is no front plane and the type stands alone.
 *
 * `as` sets the element the text renders into, defaulting to a `span` that adds
 * no semantics. Pages that make this line their heading pass `as="h1"`: the
 * heading has to be the text itself, since wrapping the whole two-layer
 * composition in an `<h1>` would put flow content inside a phrasing-only
 * element and hand screen readers the slab as part of the heading.
 *
 * Reduced motion drops both parallax rates but keeps the layout: the layers
 * still overlap, so the composition still reads as layered rather than
 * collapsing into a flat stack. The back plane's mount reveal makes the same
 * trade inside `RevealText`, which renders untransformed rather than animating
 * to an identity matrix.
 *
 * Below `md` the slab stacks under the type instead of over it — deliberately a
 * different composition, not a squeezed one. There is no room on a phone to
 * cross two blocks without one of them becoming unreadable.
 */
export function OccludedType({
  text,
  children,
  as: Text = 'span',
  className,
}: {
  text: string
  children?: ReactNode
  as?: ElementType
  className?: string
}) {
  const reduced = useReducedMotion() ?? false
  // `MD` asks in JS exactly what the `md:` widths above ask in CSS: is the
  // foreground over the type, or under it? Below it the two layers are a plain
  // stack, so parallax is not merely unnecessary but wrong — the faster
  // foreground would climb into the name and produce exactly the overlap the
  // mobile composition rules out. Parallax is the overlap's servant.
  const overlaps = useMediaQuery(MD)
  const still = reduced || !overlaps

  const frame = useRef<HTMLDivElement>(null)
  // Progress runs 0 → 1 from the block entering the viewport to it leaving, so
  // both layers are mid-travel while the block is on screen.
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'end start'] })
  const typeY = useTransform(scrollYProgress, [0, 1], [0, TYPE_TRAVEL])
  const foregroundY = useTransform(scrollYProgress, [0, 1], [0, FOREGROUND_TRAVEL])

  return (
    <div ref={frame} className={cn('relative', className)}>
      <m.div className={TYPE_WIDTH} style={still ? undefined : { y: typeY }}>
        {/* `RevealText` splits on `\n`, so the owner-approved line breaks stay
            owner-authored and each line masks and rises on its own; nothing
            here decides where a name may break. */}
        <RevealText
          as={Text}
          text={text}
          className="block font-display text-display leading-display tracking-display text-ink"
        />
      </m.div>
      {children === undefined ? null : (
        <m.div
          className={cn(
            'relative z-10 mt-[var(--space-block)] md:absolute md:right-0 md:bottom-0 md:mt-0',
            FOREGROUND_WIDTH,
          )}
          style={still ? undefined : { y: foregroundY }}
        >
          {children}
        </m.div>
      )}
    </div>
  )
}
