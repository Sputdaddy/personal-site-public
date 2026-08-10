import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** The key `public/theme-init.js` reads before first paint. */
const THEME_KEY = 'window-theme'

const ICON_SIZE = 20
const ICON_STROKE = 1.25

/**
 * The `<html>` class is the theme's source of truth, not React state: it is set
 * before this component exists, by the blocking init script, and CSS reads it
 * directly. Subscribing to it keeps the button honest no matter who flipped it.
 *
 * Both callbacks live at module scope because `useSyncExternalStore` compares
 * them by identity and would otherwise rebuild the observer every render.
 */
function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function readDarkTheme() {
  return document.documentElement.classList.contains('dark')
}

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark)
  try {
    window.localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  } catch {
    // Storage can be unavailable or full — private windows, quota, a blocked
    // origin. The theme still applies to this page view; it just is not
    // remembered, which is a far better failure than a toggle that throws.
  }
}

/**
 * The theme switch, and the only control in the footer.
 *
 * Both the icon and the label name the *action*, never the current state, and
 * the accessible name spells it out in full — a colour change alone would leave
 * the state invisible to anyone who cannot see the two palettes side by side.
 * The visible word is contained in that accessible name, so speech input can
 * still address the control by what it reads.
 *
 * The initial state comes from the class on `<html>`, never from the OS: this
 * site is art-directed light on a first visit and only the visitor's own stored
 * choice changes that.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useSyncExternalStore(subscribeToTheme, readDarkTheme)
  const next = dark ? 'light' : 'dark'
  const Icon = dark ? Sun : Moon

  return (
    <Button
      type="button"
      variant="pill"
      className={className}
      aria-label={`Switch to ${next} theme`}
      onClick={() => applyTheme(!dark)}
    >
      {/* The explicit `size-5` opts out of the button's `[&_svg]:size-4` rule,
          which would otherwise shrink the icon below the system's 20px size. */}
      <Icon className="size-5" size={ICON_SIZE} strokeWidth={ICON_STROKE} aria-hidden="true" />
      {next}
    </Button>
  )
}
