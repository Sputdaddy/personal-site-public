import { useLayoutEffect, useState } from 'react'
import type { JSX } from 'react'
import { useLocation, useOutlet } from 'react-router'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'

import { Footer } from '@/components/Footer'
import { GrainOverlay } from '@/components/GrainOverlay'
import { Nav } from '@/components/Nav'
import { SkipLink } from '@/components/SkipLink'
import { ease, routeCrossfade, routeWipe } from '@/lib/motion'
import { windowForPathname } from '@/lib/windows'

/**
 * The shared chrome and the route-wipe machinery (PLAN Step 2, DESIGN 3.2).
 *
 * The outlet is captured during each RootLayout render and passed into the
 * pathname-keyed wrapper. AnimatePresence can therefore retain the departing
 * route element unchanged while its paper panel covers the viewport; once
 * covered, the destination mounts behind the panel before it continues off
 * the top. The label is the *destination* window name: the panel is announcing
 * where you arrive, not what you left.
 *
 * Under reduced motion there is never a panel. The departing and destination
 * wrappers overlap in the same grid cell and animate opacity concurrently for
 * one `routeCrossfade`. Every timing comes from `@/lib/motion`; there are no
 * literals here.
 */
export function RootLayout(): JSX.Element {
  const location = useLocation()
  const outlet = useOutlet()
  const reduced = useReducedMotion() ?? false
  const [coveringPath, setCoveringPath] = useState<string | null>(null)
  const [previousPath, setPreviousPath] = useState(location.pathname)

  // The wipe must begin in the same commit as the route change, and there is
  // no external system to subscribe to — the trigger IS the render. This is
  // React's documented "adjust state when props change" pattern: it runs
  // during render, never inside an effect, and the first mount wipes nothing
  // because previousPath starts equal to the current path.
  if (previousPath !== location.pathname) {
    setPreviousPath(location.pathname)
    if (!reduced) {
      setCoveringPath(location.pathname)
    }
  }

  // Scroll to the top before the entering page reveals.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  return (
    <>
      <SkipLink />
      <Nav />
      {/* The page is an opaque sheet stacked above the nav (`z-30`). The window
          frame's top rule is its leading edge, so scrolling wipes the banner away
          from the bottom up and keeps it hidden until you return to the top. The
          route wipe (40), grain (50) and skip link (60) still sit above it. */}
      <main
        id="main"
        tabIndex={-1}
        className="relative z-[35] grid bg-paper focus-visible:outline-none"
      >
        <AnimatePresence mode={reduced ? 'sync' : 'wait'} initial={false}>
          <m.div
            key={location.pathname}
            className="col-start-1 row-start-1"
            initial={reduced ? { opacity: 0 } : false}
            animate={reduced ? { opacity: 1 } : undefined}
            exit={{ opacity: 0 }}
            transition={{
              duration: reduced ? routeCrossfade : routeWipe,
              ease: ease.inOut,
            }}
          >
            {outlet}
          </m.div>
        </AnimatePresence>
      </main>
      <Footer />
      <GrainOverlay />
      <AnimatePresence>
        {coveringPath === location.pathname && !reduced && (
          <m.div
            key={location.pathname}
            className="fixed inset-0 z-40 grid place-items-center bg-paper"
            aria-hidden="true"
            data-slot="wipe-panel"
            initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: routeWipe, ease: ease.inOut }}
            // A stale panel's completion (rapid back-to-back navigation) must
            // not clear the panel that replaced it.
            onAnimationComplete={() =>
              setCoveringPath((current) => (current === coveringPath ? null : current))
            }
          >
            <span
              aria-hidden="true"
              data-slot="wipe-label"
              className="font-mono text-meta uppercase tracking-[0.24em] text-ink"
            >
              {windowForPathname(location.pathname).name}
            </span>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
