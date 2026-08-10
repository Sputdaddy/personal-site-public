import { cn } from '@/lib/utils'

/**
 * The window label that sits directly above every page's display line —
 * `WINDOW 01 — INDEX`. Calibrated from Ref3: a mono eyebrow at ~10px with
 * 0.28em tracking against display type is the sharpest type-contrast device in
 * the reference set, so it is promoted to a system role and rendered on every
 * route.
 *
 * It is never a heading. Each route has exactly one `<h1>` — the display name
 * on `/`, the visible page title everywhere else — and promoting this label
 * would give screen readers a second, duplicated outline entry.
 *
 * The name is upper-cased here rather than left to CSS alone so the string in
 * the accessibility tree matches the string on screen.
 *
 * Clearance below is `0.35 ×` the rendered display size — the measured Ref3
 * interval, expressed against the live `--text-display` clamp so it tracks the
 * type at every viewport instead of freezing at one breakpoint.
 */
export function Eyebrow({
  index,
  name,
  className,
}: {
  index: number
  name: string
  className?: string
}) {
  return (
    <p
      className={cn(
        'mb-[calc(var(--text-display)*0.35)] font-mono text-eyebrow uppercase tracking-eyebrow text-ash',
        className,
      )}
    >
      {`WINDOW ${String(index).padStart(2, '0')} — ${name.toUpperCase()}`}
    </p>
  )
}
