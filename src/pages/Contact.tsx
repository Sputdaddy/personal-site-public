import { useCallback, useEffect, useRef, useState } from 'react'
import type { JSX } from 'react'
import { useReducedMotion } from 'motion/react'
import { AtSign, Code, FileText } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { RevealText } from '@/components/RevealText'
import { Shell, ShellArea } from '@/components/Shell'
import { Window } from '@/components/Window'
import { Button } from '@/components/ui/button'
import { links, profile } from '@/content'
import type { ContactLink } from '@/content/types'
import { copyFeedback, emailScramble } from '@/lib/motion'
import { safeEmail, safeHref } from '@/lib/url'

const ICON_SIZE = 20
const ICON_STROKE = 1.25

/** One icon per link kind, so the column never has to guess from the URL. */
const LINK_ICONS: Record<ContactLink['kind'], LucideIcon> = {
  social: AtSign,
  code: Code,
  doc: FileText,
}

/**
 * The pool unresolved characters are drawn from: ASCII the address itself could
 * plausibly contain, so the layer reads as an address resolving rather than as
 * noise. No emoji, and nothing wider than a monospace cell — the character
 * count never changes, so the line cannot reflow while it resolves.
 */
const SCRAMBLE_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@._-+*#%'

/**
 * The mask the address wears before the first animation frame: every index
 * unresolved, the same character count, and no randomness — a `useState`
 * initializer runs during render, and render has to be pure.
 */
function maskOf(email: string): string {
  let out = ''
  for (let i = 0; i < email.length; i += 1) {
    out += SCRAMBLE_POOL.charAt(i % SCRAMBLE_POOL.length)
  }
  return out
}

/**
 * The address at one point in its resolution: every index before `progress`
 * shows its final character, every index after it shows a random one. Index `i`
 * therefore locks at `i / length` of the way through — left to right, one pass,
 * no character ever unlocking again, and `progress` of 1 returns the address
 * itself, character for character.
 */
function scrambleTo(email: string, progress: number): string {
  const resolved = progress * email.length
  let out = ''
  for (let i = 0; i < email.length; i += 1) {
    out +=
      i < resolved
        ? email.charAt(i)
        : SCRAMBLE_POOL.charAt(Math.floor(Math.random() * SCRAMBLE_POOL.length))
  }
  return out
}

/**
 * The resolving address, plus the switch that ends the resolution early.
 *
 * `still` is read during render rather than written into state, so under
 * reduced motion the final address is what the first paint contains, there is
 * no loop to schedule, and nothing has to be corrected afterwards. That is the
 * contract: the animation goes, the address does not. The real address is in
 * the accessibility tree either way — the visible layer is `aria-hidden`.
 *
 * `settle` exists for the clipboard fallback, which selects what is on screen:
 * a selection made mid-resolution would hand the visitor a mangled address.
 * Ending the resolution flips `still`, which re-runs the effect and lets its
 * own cleanup cancel the pending frame — no frame id outlives its effect.
 */
function useResolvingEmail(email: string, reduced: boolean) {
  const [settled, setSettled] = useState(false)
  const [resolving, setResolving] = useState(() => maskOf(email))
  const still = reduced || settled || email === ''

  useEffect(() => {
    if (still) return

    let frame = 0
    let started = 0

    const tick = (stamp: number) => {
      // The first frame is the origin, so the address is fully masked however
      // long the browser took to schedule it. `emailScramble` is the system's
      // token, in seconds; the frame clock is in milliseconds.
      if (started === 0) started = stamp
      const progress = Math.min((stamp - started) / (emailScramble * 1000), 1)
      setResolving(scrambleTo(email, progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [email, still])

  const settle = useCallback(() => setSettled(true), [])

  return { text: still ? email : resolving, settle }
}

/** What the live region says. Idle is silent, not a placeholder sentence. */
const COPY_STATUS = {
  idle: '',
  copied: 'COPIED',
  select: 'SELECT + COPY',
} as const

type CopyStatus = keyof typeof COPY_STATUS

/**
 * REACH — the spare window (PLAN Step 5, DESIGN 5.5).
 *
 * One address, one place to copy it, and the links that are not an address.
 * No form: a form on a personal site is a mailbox with extra steps and a
 * spam-handling problem. No obfuscation either — the full public address is
 * displayed, and the scramble is a reveal, not a disguise, which is why the
 * accessible name is the plain address from the first frame.
 *
 * Every part is conditional on its content being present: the committed seeds
 * are empty, and an empty address must never become `mailto:` with nothing
 * after it.
 */
export function Component(): JSX.Element {
  const reduced = useReducedMotion() ?? false

  const email = profile.email.trim()
  const location = profile.location.trim()
  // A link whose href cannot be a safe destination is not a link at all. The
  // `?? ''` guards hrefs the pull script drops by omitting the key.
  const safeLinks = links.filter((link) => safeHref(link.href ?? '') !== null)

  const { text: emailText, settle } = useResolvingEmail(email, reduced)
  const emailNode = useRef<HTMLAnchorElement>(null)

  // A fresh object per activation, not a bare status: clicking COPY twice must
  // restart the confirmation window, and identical state would leave the first
  // click's timer to clear it early.
  const [feedback, setFeedback] = useState<{ status: CopyStatus }>({ status: 'idle' })

  // The timer belongs to the effect that started it, so React clears it on the
  // next activation and on unmount without a stored handle.
  useEffect(() => {
    if (feedback.status === 'idle') return
    const timer = window.setTimeout(() => setFeedback({ status: 'idle' }), copyFeedback * 1000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  /**
   * The fallback for an absent or refused Clipboard API — an insecure origin, a
   * denied permission, a document that lost focus mid-write. Selecting the
   * address puts the visitor one keystroke from the same result, which is a far
   * better failure than a button that silently does nothing.
   *
   * `selectNodeContents` spans the element's children rather than character
   * offsets, so the selection still covers the whole address after `settle`
   * replaces the resolving text.
   */
  const selectEmail = useCallback(() => {
    settle()
    const node = emailNode.current
    const selection = window.getSelection()
    if (node && selection) {
      const range = document.createRange()
      range.selectNodeContents(node)
      selection.removeAllRanges()
      selection.addRange(range)
    }
    setFeedback({ status: 'select' })
  }, [settle])

  const copyEmail = useCallback(() => {
    const clipboard = navigator.clipboard
    if (!clipboard) {
      selectEmail()
      return
    }
    clipboard.writeText(email).then(() => setFeedback({ status: 'copied' }), selectEmail)
  }, [email, selectEmail])

  return (
    <Window path="/contact">
      <Shell>
        <ShellArea placement="primary">
          <RevealText
            as="h1"
            text="Contact"
            className="block font-display text-display leading-display tracking-display text-ink"
          />

          <div className="mt-[calc(var(--text-display)*0.5)]">
            {email === '' ? (
              <p data-slot="empty" className="font-mono text-meta uppercase tracking-mono text-ash">
                NO ENTRIES
              </p>
            ) : safeEmail(email) ? (
              <a
                ref={emailNode}
                data-slot="email"
                href={`mailto:${email}`}
                // Stable from the first frame: the layer below resolves, the
                // accessible name never does.
                aria-label={email}
                className="flex min-h-11 w-fit max-w-full items-center font-mono text-lede text-ink [overflow-wrap:anywhere] hover:text-accent"
              >
                <span aria-hidden="true" data-slot="email-scramble">
                  {emailText}
                </span>
              </a>
            ) : (
              // A malformed address cannot become a mailto: link, but it is
              // still shown so the copy affordance keeps working.
              <p
                data-slot="email"
                className="flex min-h-11 w-fit max-w-full items-center font-mono text-lede text-ink [overflow-wrap:anywhere] hover:text-accent"
              >
                <span aria-hidden="true" data-slot="email-scramble">
                  {emailText}
                </span>
              </p>
            )}
          </div>

          {location === '' ? null : (
            <p className="mt-[calc(var(--text-display)*0.4)] font-mono text-meta tracking-mono text-ash">
              {location}
            </p>
          )}

          {email === '' ? null : (
            <div className="mt-[calc(var(--text-display)*0.6)] flex flex-wrap items-center gap-6">
              <Button type="button" variant="pill" data-slot="copy" onClick={copyEmail}>
                COPY
              </Button>
              {/* Rendered from the start and never conditionally mounted: a live
                  region inserted alongside its own message is announced by
                  nothing. `min-h-5` holds its line so the row cannot shift. */}
              <p
                data-slot="copy-status"
                aria-live="polite"
                className="min-h-5 font-mono text-meta uppercase tracking-mono text-ash"
              >
                {COPY_STATUS[feedback.status]}
              </p>
            </div>
          )}
        </ShellArea>
      </Shell>

      <Shell className="mt-[var(--space-section)]">
        <ShellArea placement="primary">
          {safeLinks.length === 0 ? (
            <p data-slot="empty" className="font-mono text-meta uppercase tracking-mono text-ash">
              NO ENTRIES
            </p>
          ) : (
            <ul data-slot="contact-links" className="flex flex-col items-start">
              {safeLinks.map((link) => {
                const Icon = LINK_ICONS[link.kind]
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="flex min-h-11 items-center gap-4 font-mono text-body text-ink hover:text-accent"
                    >
                      {/* The label is the accessible name; the icon only says
                          which kind of destination it is. */}
                      <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE} aria-hidden="true" />
                      {link.label}
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </ShellArea>
      </Shell>
    </Window>
  )
}
