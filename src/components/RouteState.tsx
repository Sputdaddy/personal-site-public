import type { JSX } from 'react'

import { Shell, ShellArea } from '@/components/Shell'

export function RouteLoading(): JSX.Element {
  return (
    <main
      id="main"
      data-slot="route-loading"
      aria-busy="true"
      className="min-h-dvh bg-paper py-[var(--space-section)] text-ink"
    >
      <Shell>
        <ShellArea placement="primary">
          <p
            role="status"
            aria-live="polite"
            className="font-mono text-meta uppercase tracking-mono text-ash"
          >
            LOADING WINDOW
          </p>
        </ShellArea>
      </Shell>
    </main>
  )
}

/**
 * Root route errors deliberately expose no exception text or stack. A stale
 * lazy chunk after a deployment and an unexpected render failure take the
 * same recovery path: reload the current document to receive the newest asset
 * map, or return to the index.
 */
export function RouteError(): JSX.Element {
  return (
    <main
      id="main"
      data-slot="route-error"
      className="min-h-dvh bg-paper py-[var(--space-section)] text-ink"
    >
      <Shell>
        <ShellArea placement="primary">
          <div role="alert">
            <p className="font-mono text-meta uppercase tracking-mono text-ash">
              WINDOW UNAVAILABLE
            </p>
            <h1 className="mt-[var(--space-block)] max-w-[var(--measure)] font-display text-h2 leading-h2">
              Unable to open this window.
            </h1>
            <p className="mt-[var(--space-block)] max-w-[var(--measure)] text-body text-ash">
              Reload the page to request the current version, or return to the index.
            </p>
            <div className="mt-[var(--space-block)] flex flex-wrap gap-4">
              <button
                type="button"
                className="min-h-11 border border-rule px-4 font-mono text-meta uppercase tracking-mono hover:border-accent hover:text-accent"
                onClick={() => window.location.reload()}
              >
                RELOAD
              </button>
              <a
                href="/"
                className="flex min-h-11 items-center border border-rule px-4 font-mono text-meta uppercase tracking-mono hover:border-accent hover:text-accent"
              >
                RETURN TO INDEX
              </a>
            </div>
          </div>
        </ShellArea>
      </Shell>
    </main>
  )
}
