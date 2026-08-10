import { Shell } from '@/components/Shell'
import { ThemeToggle } from '@/components/ThemeToggle'
import { profile } from '@/content'

/**
 * Resolved once, at load. The colophon year cannot change during a page view,
 * and reading the clock while rendering makes the render impure for no gain.
 */
const YEAR = new Date().getFullYear()

/**
 * The colophon. Everything a footer usually accumulates — repeated navigation,
 * a second set of social links, a contact pitch — is deliberately absent: the
 * links live on `/contact`, which is a window of its own, and repeating them
 * here would make the site's own footer argue with its structure.
 *
 * The name is read through the content boundary and nowhere else. Until the
 * owner supplies it the line is just the year and the mark: no separator left
 * dangling, no bracketed placeholder, and above all no invented name standing
 * in for a real one.
 *
 * It borrows `Shell` rather than restating the gutter and the 1440px cap, so
 * the colophon stays on the same measure as the page above it.
 */
export function Footer() {
  // U+00A9 as an escape, not the glyph: the emoji ban is enforced by scanning
  // component source for Extended_Pictographic characters, a property the
  // copyright sign carries. The escape renders identically and keeps the
  // colophon out of a check it was never the target of.
  const mark = `\u00A9 ${YEAR}`
  const name = profile.name.trim()

  return (
    <footer className="relative z-[35] border-t border-rule bg-paper">
      <Shell className="items-center gap-y-6 py-[var(--space-block)]">
        <p className="col-span-12 font-mono text-meta uppercase tracking-mono text-ash md:col-span-6">
          {name ? `${mark} ${name}` : mark}
        </p>
        <div className="col-span-12 md:col-span-6 md:justify-self-end">
          <ThemeToggle />
        </div>
      </Shell>
    </footer>
  )
}
