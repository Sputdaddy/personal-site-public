import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * The three placements (PLAN.md "Layout rule"): `primary` opens hard left across
 * columns 1–8, `offset` is the indented counterweight across columns 4–12, and
 * `full` takes all twelve columns for compositions that place their own parts
 * on the grid — the `/` name band with its slab in columns 10–12, the `/mind`
 * canvas. `full` is a span, not a centring device: what sits inside it is still
 * placed off-axis by the page.
 *
 * They only take effect at `md` and up. Below that every area spans the full
 * twelve columns, because mobile is a different composition, not a squeezed
 * desktop — an eight-column measure on a 390px screen is just a narrow column.
 */
const placements = {
  primary: 'md:col-start-1 md:col-span-8',
  offset: 'md:col-start-4 md:col-span-9',
  full: 'md:col-start-1 md:col-span-12',
} as const

/**
 * The asymmetric grid: 12 columns, `--gutter` of horizontal padding, capped at
 * 1440px.
 *
 * The cap is centred in the viewport — a container bound, not a composition.
 * Nothing here centres *content*: placement is `ShellArea`'s job and every
 * variant it offers is off-centre, so no page can fall back to the banned
 * centred stack by accident.
 *
 * The column gap is half a gutter. `--gutter` is sized as the page's outer
 * inset; spending it again between twelve columns would leave gaps wider than
 * the columns they separate. Halving the existing token keeps the grid in
 * proportion without introducing a new spacing constant.
 */
export function Shell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mx-auto grid w-full max-w-[1440px] grid-cols-12 gap-x-[calc(var(--gutter)/2)] px-[var(--gutter)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Places one block of content on the `Shell` grid. */
export function ShellArea({
  placement,
  children,
  className,
}: {
  placement: keyof typeof placements
  children: ReactNode
  className?: string
}) {
  return <div className={cn('col-span-12', placements[placement], className)}>{children}</div>
}
