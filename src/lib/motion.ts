/**
 * The single source of motion truth.
 *
 * Every animation in the app — components, layouts, pages — imports its
 * durations, delays, easings and stagger from this module. An inline timing
 * literal anywhere else is a defect, not a shortcut: it puts the value beyond
 * the reach of a global tempo change and beyond the reach of review.
 */

/**
 * A cubic-bezier easing tuple. Deliberately mutable: motion's `Easing` accepts
 * `readonly [number, number, number, number]`, and a mutable tuple satisfies
 * it, while an `as const` literal array would freeze these into narrow
 * readonly literal types that read poorly at every call site.
 */
export type Bezier = [number, number, number, number]

/**
 * `out` settles without overshoot — the default for reveals, frame draws and
 * underlines. `inOut` is symmetric and reserved for the route wipe and the
 * ScrollCue loop. Nothing in the reference set bounces.
 */
export const ease: { out: Bezier; inOut: Bezier } = {
  out: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
}

/** Durations, in seconds. */
export const dur = { xs: 0.18, sm: 0.32, md: 0.56, lg: 0.9 } as const

/** Reserved for pointer-tracked motion only (see `Magnetic`). */
export const spring = {
  soft: { type: 'spring', stiffness: 220, damping: 30, mass: 0.9 },
} as const

/** Delay between successive items in a staggered sequence, in seconds. */
export const stagger = 0.06

/** Route transition: the paper panel's wipe, each direction, in seconds. */
export const routeWipe = 0.42

/** Route transition under reduced motion: opacity crossfade, in seconds. */
export const routeCrossfade = 0.15

/** `WindowFrame`: gap between the four edge draws, in seconds. */
export const frameEdgeDelay = 0.04

/** `ScrollCue`: period of the hairline tick loop, in seconds. */
export const scrollCueLoop = 1.8

/** `/contact`: time for the scrambled email to resolve, in seconds. */
export const emailScramble = 0.9

/** `/contact`: how long the copy button reads `COPIED`, in seconds. */
export const copyFeedback = 1.6
