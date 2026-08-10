import { useState, useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router'
import { m, useReducedMotion } from 'motion/react'
import { profile } from '@/content'
import { dur, ease } from '@/lib/motion'
import { windowForPathname, windowNumber, windows } from '@/lib/windows'
import { cn } from '@/lib/utils'
import { Shell } from '@/components/Shell'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

/** Scroll depth, in px, past which the name condenses and the bar fills. */
const CONDENSE_AT = 96

/**
 * Module scope so `useSyncExternalStore` compares them by identity — and so the
 * bar is correct on mount for a visitor who arrives mid-page (ScrollCue's
 * pattern). Both swaps (name → monogram, transparent → paper fill) are instant
 * class/render switches: scroll feedback is state, not animation, so no
 * transition classes appear here.
 */
function subscribeToScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}

function readCondensed() {
  return window.scrollY > CONDENSE_AT
}

/**
 * The top-pinned chrome bar (PLAN.md Step 2).
 *
 * `md` and up: the owner's name hard-left (condensing to its monogram past
 * `CONDENSE_AT`) and the five mono window links hard-right. The bar carries no
 * rule of its own: the window frame's annotated top hairline is the only line
 * there, and the page sheet (`RootLayout`, `z-35`) scrolls up over this bar,
 * wiping it away from the bottom up until the visitor returns to the top.
 *
 * `has-[:focus-visible]:z-[36]` lifts the bar back above that sheet when a link
 * takes *keyboard* focus, so tabbing never lands on a control hidden behind the
 * page — and the condensed paper fill is what keeps it legible when it does.
 * It deliberately is not `focus-within`: a mouse click also focuses the anchor,
 * which pinned the bar above the sheet for the rest of the visit and stopped
 * the wipe until a reload. `:focus-visible` is the keyboard-only signal.
 * The active route carries `aria-current="page"` plus an
 * accent hairline that draws itself in (`scaleX` 0→1, `dur.sm`/`ease.out`) —
 * color is never the only state signal. No `layoutId`: `LazyMotion` loads
 * `domAnimation`, which has no layout features.
 *
 * Below `md`: the monogram permanently, plus a mono MENU pill opening the
 * shadcn Sheet from the right. The Sheet holds the same five links as a
 * left-aligned numbered list; selecting one closes the Sheet before
 * navigation, and Radix owns Escape, outside-click, and focus restore.
 *
 * The identity block renders only when `profile.name` is non-empty — a blank
 * profile degrades to the links (and MENU) alone, never an invented monogram.
 */
export function Nav() {
  const { pathname } = useLocation()
  const activeWindow = windowForPathname(pathname)
  const reduced = useReducedMotion() ?? false
  const condensed = useSyncExternalStore(subscribeToScroll, readCondensed)
  const [open, setOpen] = useState(false)

  const name = profile.name.trim()
  const monogram = name ? name.charAt(0).toUpperCase() : ''

  return (
    <header
      className={cn(
        'sticky top-0 z-30 has-[:focus-visible]:z-[36]',
        condensed ? 'bg-paper/92' : 'bg-transparent',
      )}
    >
      <Shell className="items-center py-3">
        {name && (
          <div className="col-span-6 flex items-center">
            <Link
              to="/"
              aria-label={name}
              className="inline-flex h-11 items-center font-mono text-meta uppercase tracking-mono text-ink"
            >
              {/* md and up: the full name, condensing to the monogram on scroll */}
              <span className="hidden md:inline">{condensed ? monogram : name}</span>
              {/* below md: the monogram, permanently */}
              <span className="md:hidden">{monogram}</span>
            </Link>
          </div>
        )}

        {/* Desktop: the five windows, hard-right */}
        <nav
          aria-label="Site"
          className="col-start-7 col-span-6 hidden items-center justify-end gap-8 md:flex"
        >
          {windows.map((w) => {
            const active = activeWindow.path === w.path
            return (
              <Link
                key={w.path}
                to={w.path}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-11 items-center font-mono text-meta uppercase tracking-mono hover:text-ink',
                  active ? 'text-ink' : 'text-ash',
                )}
              >
                {w.name}
                <m.span
                  aria-hidden="true"
                  className="absolute bottom-2 left-0 h-px w-full origin-left bg-accent"
                  initial={false}
                  style={reduced ? { scaleX: active ? 1 : 0 } : undefined}
                  animate={reduced ? undefined : { scaleX: active ? 1 : 0 }}
                  transition={{ duration: dur.sm, ease: ease.out }}
                />
              </Link>
            )
          })}
        </nav>

        {/* Mobile: MENU opens the Sheet from the right */}
        <div className="col-start-7 col-span-6 flex items-center justify-end md:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="pill">MENU</Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle className="sr-only">Site menu</SheetTitle>
              </SheetHeader>
              {/* px matches SheetHeader's p-4; mt clears the 44px close button */}
              <nav aria-label="Site" className="mt-8 px-4">
                <ol>
                  {windows.map((w) => {
                    const active = activeWindow.path === w.path
                    return (
                      <li key={w.path}>
                        <Link
                          to={w.path}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            'flex min-h-11 items-center gap-4',
                            active ? 'text-ink' : 'text-ash',
                          )}
                        >
                          <span className="font-mono text-eyebrow tracking-eyebrow text-ash">
                            {windowNumber(w.index)}
                          </span>
                          {/* the underline, not the color, carries the active state */}
                          <span
                            className={cn(
                              'font-mono text-meta uppercase tracking-mono',
                              active && 'underline underline-offset-8',
                            )}
                          >
                            {w.name}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </Shell>
    </header>
  )
}
