import type { JSX, ReactNode } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import type { LinkProps } from 'react-router'

import { OccludedType } from '@/components/OccludedType'
import { ScrollCue } from '@/components/ScrollCue'
import { Shell, ShellArea } from '@/components/Shell'
import { Window } from '@/components/Window'
import { profile } from '@/content'
import { dur, ease } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { windowForPathname, windowNumber, windows } from '@/lib/windows'

/**
 * This route's own row in the window table, resolved once: the table is static,
 * and the page states which window it is exactly once (to `Window`) rather than
 * restating its number or name.
 */
const INDEX_WINDOW = windowForPathname('/')

/**
 * The element `OccludedType` renders the name into.
 *
 * It forwards only `className` to that element, and the slot has to sit on the
 * heading itself, so the attribute travels with the element type instead of as
 * a prop. Module scope keeps the type's identity stable — declared inside the
 * page it would be a new component every render, remounting the heading and
 * restarting its reveal.
 */
function IndexName({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <h1 data-slot="index-name" className={className}>
      {children}
    </h1>
  )
}

/**
 * The index rows are links that animate themselves, so the anchor has to be the
 * motion component: motion's focus gesture listens on the element it is given
 * and native `focus` does not bubble, so a motion wrapper around a `Link` would
 * never see keyboard focus land inside it.
 *
 * The second type argument is the tag name motion uses to decide whether the
 * result is a plain DOM component. Any real tag would discard `Link`'s own
 * props and leave `to` untyped, so it names the component instead.
 */
const MotionLink = m.create<LinkProps, 'Link'>(Link)

/** Accent fill across the whole band, text to paper — hover and keyboard focus alike. */
const ROW_FILL = { backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }

/**
 * The resting state, named with the same variable references as the fill.
 *
 * Motion inlines whatever a gesture lands on. Left to infer its own resting
 * value it captures the *resolved* colour at mount and writes that back on
 * hover-out, so a row the visitor had touched kept the old palette's ink
 * through a theme swap and rendered ink-on-ink. Naming the variables keeps the
 * inline style themeable, because the swap on `.dark` re-resolves them.
 */
const ROW_REST = { backgroundColor: 'transparent', color: 'var(--color-ink)' }

/**
 * The same two values as plain state classes. The fill is the row's affordance
 * rather than decoration, so reduced motion keeps it and drops only the
 * crossfade: these classes carry no transition of their own, so they apply
 * instantly and motion stays out of the way entirely.
 */
const ROW_FILL_INSTANT =
  'hover:bg-accent hover:text-paper focus-visible:bg-accent focus-visible:text-paper'

/**
 * INDEX — the masthead window (PLAN Step 5, DESIGN 5.1).
 *
 * The first viewport is one composition: the name in the back plane, the ink
 * `NOW` slab across its lower-right corner, the lede, and the scroll cue that
 * closes it. Everything below is the site's own index — the five windows as a
 * 1:5:6 table, built from the route table so the numbers, names and
 * descriptions exist in exactly one place.
 *
 * The seeds are empty by decision, not by accident, so every part of the
 * composition is conditional: an absent name falls back to the window's own
 * label (chrome, never an invented person), and a masthead with nothing to say
 * says `NO ENTRIES` instead of borrowing copy from somewhere.
 */
export function Component(): JSX.Element {
  const reduced = useReducedMotion() ?? false

  const name = profile.name.trim()
  const role = profile.role.trim()
  const oneLiner = profile.oneLiner.trim()
  const now = profile.now
  const hasLede = role !== '' || oneLiner !== ''

  return (
    <Window path={INDEX_WINDOW.path}>
      {/* The column starts after both the sticky Nav and `Window`'s eyebrow,
          so all of that chrome has to come out of its viewport allowance:
          4.3125rem is the Nav's h-11 + py-3 + border, while the eyebrow owns
          its normal line box and the 0.35-display clearance. The cue can then
          close the first viewport instead of beginning below its fold. */}
      <Shell>
        <ShellArea
          placement="full"
          className="flex min-h-[calc(100svh_-_var(--space-section)_-_4.3125rem_-_var(--text-eyebrow)*1.5_-_var(--text-display)*0.35)] flex-col"
        >
          <OccludedType as={IndexName} text={name || INDEX_WINDOW.name}>
            {now.length > 0 ? (
              <div data-slot="now" className="bg-ink p-6 text-paper">
                <p className="font-mono text-meta uppercase tracking-mono">NOW</p>
                <ul className="mt-6 flex flex-col gap-3">
                  {now.map((item, i) => (
                    <li key={`${i}:${item}`} className="font-mono text-meta leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : undefined}
          </OccludedType>

          {hasLede ? (
            <p className="mt-[calc(var(--text-display)*0.5)] max-w-[var(--measure)] font-sans text-lede text-ink">
              {/* Instrument Serif italic against Space Grotesk roman. The
                  italic cannot be the sans face: `font-synthesis: none` means a
                  font without an italic cut simply renders upright, and the
                  display italic is the cut this system ships for it. */}
              {role === '' ? null : <i className="font-display italic">{role}</i>}
              {role === '' || oneLiner === '' ? null : ' '}
              {oneLiner}
            </p>
          ) : now.length === 0 ? (
            <div className="mt-[calc(var(--text-display)*0.5)]">
              <p data-slot="empty" className="font-mono text-meta uppercase tracking-mono text-ash">
                NO ENTRIES
              </p>
            </div>
          ) : null}

          <ScrollCue className="mt-auto" />
        </ShellArea>
      </Shell>

      <Shell className="mt-[var(--space-section)]">
        <ShellArea placement="full">
          <ul className="border-t border-rule">
            {windows.map((route) => (
              <li key={route.path} className="border-b border-rule">
                <MotionLink
                  to={route.path}
                  data-slot="window-link"
                  aria-current={route.path === INDEX_WINDOW.path ? 'page' : undefined}
                  initial={false}
                  animate={reduced ? undefined : ROW_REST}
                  whileHover={reduced ? undefined : ROW_FILL}
                  whileFocus={reduced ? undefined : ROW_FILL}
                  transition={{ duration: dur.xs, ease: ease.out }}
                  // The fill bleeds past the text on both sides while the
                  // padding puts the number back on the grid line the display
                  // type above starts from.
                  className={cn(
                    'grid min-h-11 grid-cols-1 gap-y-1 py-4 text-ink',
                    '-mx-[calc(var(--gutter)/4)] px-[calc(var(--gutter)/4)]',
                    'md:grid-cols-12 md:items-baseline md:gap-x-[calc(var(--gutter)/2)]',
                    reduced && ROW_FILL_INSTANT,
                  )}
                >
                  {/* Below `md` the number and the name share the first line and
                      the description takes the second; `contents` dissolves the
                      pairing at `md` so all three land on the 1:5:6 grid. */}
                  <span className="flex items-baseline gap-4 md:contents">
                    <span className="font-mono text-eyebrow tracking-eyebrow md:col-span-1">
                      {windowNumber(route.index)}
                    </span>
                    <span className="font-mono text-meta uppercase tracking-mono md:col-span-5">
                      {route.name}
                    </span>
                  </span>
                  {/* No colour separates the columns: the fill animates one
                      inherited `color`, so the hierarchy is carried by the type
                      scale and the description stays legible on accent. */}
                  <span className="text-body md:col-span-6">{route.description}</span>
                </MotionLink>
              </li>
            ))}
          </ul>
        </ShellArea>
      </Shell>
    </Window>
  )
}
