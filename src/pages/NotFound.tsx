import type { JSX } from 'react'

import { RevealText } from '@/components/RevealText'
import { Shell, ShellArea } from '@/components/Shell'
import { Window } from '@/components/Window'
import { voidWindow } from '@/lib/windows'

/**
 * VOID — the sixth route (PLAN Step 2, DESIGN 5.6).
 *
 * It wears the same chrome as the five windows, numbered `00` so the frame and
 * eyebrow convention holds on every route, and holds nothing but its own name
 * and the route table's line about it. Nothing is fabricated here to fill the
 * page: an unmapped path has no content by definition.
 */
export function Component(): JSX.Element {
  return (
    <Window path={voidWindow.path}>
      <Shell>
        <ShellArea placement="primary">
          <RevealText
            as="h1"
            text={voidWindow.name}
            className="block font-display text-display leading-display tracking-display text-ink"
          />
          <p className="mt-[var(--space-block)] max-w-[var(--measure)] font-mono text-meta uppercase tracking-mono text-ash">
            {voidWindow.description}
          </p>
        </ShellArea>
      </Shell>
    </Window>
  )
}
