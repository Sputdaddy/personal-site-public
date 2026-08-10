import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { m, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { COARSE_POINTER, useMediaQuery } from '@/lib/media-query'
import { spring } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** How near, in px, the pointer must come before the child answers it. */
const RADIUS = 120

/** How far, in px, the child leans when the pointer is at that radius. */
const PULL = 8

/**
 * Pointer-follow wrapper: the child leans up to `PULL` px toward the cursor
 * once the cursor is inside `RADIUS`, on a soft spring so it settles rather
 * than snapping. This is the one place `spring.soft` is used — pointer-tracked
 * motion is the only motion in the system allowed to overshoot at all.
 *
 * It genuinely switches off rather than animating to zero. On a coarse pointer
 * there is no cursor to lean toward, and under reduced motion the lean is
 * exactly the kind of decorative movement the preference asks us to drop, so in
 * both cases the child renders in the same box with no listeners attached at
 * all — nothing subscribes to `pointermove` for an effect nobody will see.
 *
 * The pointer is tracked on `window`, not on the element: the whole point is to
 * react before the cursor arrives, which an element-scoped listener cannot do.
 */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion() ?? false
  const coarse = useMediaQuery(COARSE_POINTER)
  const inert = reduced || coarse

  const element = useRef<HTMLSpanElement>(null)
  const towardX = useMotionValue(0)
  const towardY = useMotionValue(0)
  const x = useSpring(towardX, spring.soft)
  const y = useSpring(towardY, spring.soft)

  useEffect(() => {
    if (inert) return

    const release = () => {
      towardX.set(0)
      towardY.set(0)
    }

    const follow = (event: PointerEvent) => {
      const node = element.current
      if (!node) return

      const box = node.getBoundingClientRect()
      const dx = event.clientX - (box.left + box.width / 2)
      const dy = event.clientY - (box.top + box.height / 2)

      if (Math.hypot(dx, dy) > RADIUS) {
        release()
        return
      }

      // Scaling each axis by the same `distance / RADIUS` factor keeps the lean
      // pointed straight at the cursor and caps its length at `PULL`, so no
      // separate clamp is needed.
      towardX.set((dx / RADIUS) * PULL)
      towardY.set((dy / RADIUS) * PULL)
    }

    window.addEventListener('pointermove', follow, { passive: true })
    // Without this the child stays leaning at whatever it last saw if the
    // pointer leaves the window while still inside the radius.
    document.addEventListener('pointerleave', release)

    return () => {
      window.removeEventListener('pointermove', follow)
      document.removeEventListener('pointerleave', release)
      release()
    }
  }, [inert, towardX, towardY])

  // Identical box in both modes: switching the effect off must not move
  // anything on the page.
  const box = cn('inline-block', className)

  if (inert) {
    return <span className={box}>{children}</span>
  }

  return (
    <m.span ref={element} className={box} style={{ x, y }}>
      {children}
    </m.span>
  )
}
