import type { JSX } from 'react'

import { PursuitCard } from '@/components/PursuitCard'
import { RevealText } from '@/components/RevealText'
import { Shell, ShellArea } from '@/components/Shell'
import { Window } from '@/components/Window'
import { pursuits } from '@/content'

/**
 * CURIOSITY — associative thinking (PLAN Step 6, DESIGN 5.3).
 *
 * The counterweight to PRACTICE: instead of one line travelling sideways, a
 * dense grid that packs its own gaps. `Shell` supplies the page's inset, cap
 * and twelve columns; the grid below spans all of them and adds the dense flow
 * and the row rhythm, so a tile's span is still measured in page columns.
 */
export function Component(): JSX.Element {
  const hasPursuits = pursuits.length > 0

  return (
    <Window path="/play">
      <Shell>
        <ShellArea placement="primary">
          <RevealText
            as="h1"
            text="Curiosity"
            className="block font-display text-display leading-display tracking-display text-ink"
          />
          {hasPursuits ? null : (
            <div className="mt-[calc(var(--text-display)*0.5)]">
              <p
                data-slot="empty"
                className="font-mono text-meta uppercase tracking-mono text-ash"
              >
                NO ENTRIES
              </p>
            </div>
          )}
        </ShellArea>
      </Shell>
      {hasPursuits ? (
        <Shell className="mt-[var(--space-section)]">
          <ShellArea placement="full">
            <div
              data-slot="pursuit-grid"
              className="grid grid-cols-1 gap-y-[calc(var(--gutter)/2)] md:auto-rows-[clamp(4rem,8vw,7rem)] md:grid-cols-12 md:gap-x-[calc(var(--gutter)/2)] md:[grid-auto-flow:dense]"
            >
              {pursuits.map((pursuit) => (
                <PursuitCard key={pursuit.slug} pursuit={pursuit} />
              ))}
            </div>
          </ShellArea>
        </Shell>
      ) : null}
    </Window>
  )
}
