import { useRef } from 'react'
import type { PointerEvent } from 'react'
import type { MotionValue } from 'motion/react'
import { m, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

import type { Pursuit } from '@/content/types'
import { COARSE_POINTER, useMediaQuery } from '@/lib/media-query'
import { spring } from '@/lib/motion'
import { safeHref, safeImageUrl } from '@/lib/url'
import { cn } from '@/lib/utils'

/**
 * `weight` buys area on the grid and nothing else (DESIGN 5.3). It never
 * changes the type scale, the anatomy or the order — the grid's dense flow
 * packs the gaps, while the DOM keeps reading and tab order as authored.
 */
const spans: Record<Pursuit['weight'], string> = {
  1: 'md:col-span-3 md:row-span-3',
  2: 'md:col-span-4 md:row-span-4',
  3: 'md:col-span-6 md:row-span-5',
}

/** Furthest the card leans toward the pointer, in degrees. */
const TILT = 3

/** Viewing distance for that lean, in px. Shallower reads as a hinge, not a card. */
const PERSPECTIVE = 900

/** Travel of the card's media layer across one full viewport pass, in px. */
const PARALLAX = 24

/** Hairline tile; the media layer is clipped to it and the type sits on paper. */
const face = 'relative flex min-h-11 flex-col overflow-hidden border border-rule bg-paper'

/**
 * The card's contents, identical whether or not it is a link: the interaction
 * is a property of the tile, never of what the tile says.
 */
function CardFace({ pursuit, y }: { pursuit: Pursuit; y?: MotionValue<number> }) {
  // The image URL is a resource sink of its own: safeHref governs link
  // targets, but `src` needs the same scheme gate. A rejected URL simply
  // means the tile falls back to its typographic initial.
  const image =
    pursuit.image && safeImageUrl(pursuit.image.url) !== null ? pursuit.image : undefined
  const initial = Array.from(pursuit.title.trim())[0] ?? ''

  return (
    <>
      {/* Only a photograph needs slack above and below to be parallaxed
          without exposing its edge; the glyph is meant to run off the tile. */}
      <m.div
        className={cn(
          'pointer-events-none absolute inset-x-0',
          image ? '-top-8 -bottom-8' : 'inset-y-0',
        )}
        style={y ? { y } : undefined}
      >
        {image ? (
          <img
            src={image.url}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
            // The LQIP is a raster of the image itself, painted underneath it
            // until the real bytes land — a stand-in for this photograph, not
            // a decorative fill.
            style={
              image.lqip
                ? {
                    backgroundImage: `url("${image.lqip}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : undefined
            }
          />
        ) : (
          // No photograph, so the title supplies its own image: its initial in
          // the display face, oversized and cropped by the tile. Decorative —
          // the letter is already on screen as the heading's first character.
          <span
            aria-hidden="true"
            className="absolute top-[-0.16em] right-[-0.06em] select-none font-display text-display leading-display text-rule"
          >
            {initial}
          </span>
        )}
      </m.div>
      {/* The type sits on a solid paper plinth rather than over the media: no
          scrim, no gradient, and the smallest tile still reads. */}
      <div className="relative mt-auto w-full bg-paper p-4">
        <p className="font-mono text-meta uppercase tracking-mono text-ash">{pursuit.kind}</p>
        <h2 className="mt-1 font-display text-h3 leading-h2 text-ink group-hover:text-accent">
          {pursuit.title}
        </h2>
        <p className="mt-2 line-clamp-3 text-body text-ash">{pursuit.blurb}</p>
      </div>
    </>
  )
}

/**
 * Scroll-only response for a linked tile on a coarse pointer.
 *
 * Parallax follows the viewport, not the cursor, so touch keeps it. Keeping
 * this separate from `TiltCard` avoids allocating pointer springs that can
 * never receive a fine-pointer move.
 */
function ParallaxCard({ pursuit, href }: { pursuit: Pursuit; href: string }) {
  const card = useRef<HTMLAnchorElement>(null)
  const { scrollYProgress } = useScroll({ target: card, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [PARALLAX, -PARALLAX])

  return (
    <m.a
      ref={card}
      href={href}
      data-slot="pursuit-card"
      data-weight={pursuit.weight}
      data-interactive="true"
      className={cn(face, 'group hover:border-accent', spans[pursuit.weight])}
    >
      <CardFace pursuit={pursuit} y={y} />
    </m.a>
  )
}

/** A linked tile with both fine-pointer tilt and scroll parallax. */
function TiltCard({ pursuit, href }: { pursuit: Pursuit; href: string }) {
  const card = useRef<HTMLAnchorElement>(null)
  const { scrollYProgress } = useScroll({ target: card, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [PARALLAX, -PARALLAX])

  const towardX = useMotionValue(0)
  const towardY = useMotionValue(0)
  const rotateX = useSpring(towardX, spring.soft)
  const rotateY = useSpring(towardY, spring.soft)

  const lean = (event: PointerEvent<HTMLAnchorElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    // −0.5 … 0.5 on each axis, doubled into −1 … 1, so the corners reach
    // exactly TILT degrees and the centre reaches none.
    towardX.set(-((event.clientY - box.top) / box.height - 0.5) * 2 * TILT)
    towardY.set(((event.clientX - box.left) / box.width - 0.5) * 2 * TILT)
  }

  const settle = () => {
    towardX.set(0)
    towardY.set(0)
  }

  return (
    <m.a
      ref={card}
      href={href}
      data-slot="pursuit-card"
      data-weight={pursuit.weight}
      data-interactive="true"
      className={cn(face, 'group hover:border-accent', spans[pursuit.weight])}
      style={{ rotateX, rotateY, transformPerspective: PERSPECTIVE }}
      onPointerMove={lean}
      onPointerLeave={settle}
    >
      <CardFace pursuit={pursuit} y={y} />
    </m.a>
  )
}

/**
 * A pursuit as a tile on the dense grid.
 *
 * Linked pursuits always answer scroll unless motion is reduced. Fine pointers
 * additionally get the tilt; coarse pointers take the scroll-only component.
 * Static tiles subscribe to neither effect. An href rejected by safeHref is
 * treated as absent: the tile is never a script carrier.
 */
export function PursuitCard({ pursuit }: { pursuit: Pursuit }) {
  const reduced = useReducedMotion() ?? false
  const coarse = useMediaQuery(COARSE_POINTER)

  const href = safeHref(pursuit.href ?? '')

  if (href !== null && !reduced) {
    return coarse ? (
      <ParallaxCard pursuit={pursuit} href={href} />
    ) : (
      <TiltCard pursuit={pursuit} href={href} />
    )
  }

  if (href !== null) {
    return (
      <a
        href={href}
        data-slot="pursuit-card"
        data-weight={pursuit.weight}
        data-interactive="true"
        className={cn(face, 'group hover:border-accent', spans[pursuit.weight])}
      >
        <CardFace pursuit={pursuit} />
      </a>
    )
  }

  return (
    <div
      data-slot="pursuit-card"
      data-weight={pursuit.weight}
      data-interactive="false"
      className={cn(face, spans[pursuit.weight])}
    >
      <CardFace pursuit={pursuit} />
    </div>
  )
}
