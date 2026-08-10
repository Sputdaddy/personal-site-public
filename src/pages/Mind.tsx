import type { JSX } from 'react'
import { nodes } from '@/content'
import { MindGraph } from '@/components/MindGraph'
import { RevealText } from '@/components/RevealText'
import { Shell, ShellArea } from '@/components/Shell'
import { Window } from '@/components/Window'

/**
 * TOPOLOGY — window 04 (PLAN.md Step 7, DESIGN 5.4).
 *
 * The display line opens hard left across the primary columns; the graph takes
 * all twelve and places itself against the right edge of them, so the window's
 * composition is the offset between the two.
 *
 * The graph is the page's whole body — there is no summary paragraph, because the
 * nodes are the description of how the owner thinks and a paraphrase above them
 * would be a second, weaker version of the same claim. With no nodes there is no
 * graph to draw and nothing that could stand in for one, so the window states
 * that instead of assembling a diagram out of nothing.
 */
export function Component(): JSX.Element {
  return (
    <Window path="/mind">
      <Shell>
        <ShellArea placement="primary">
          <RevealText
            as="h1"
            text="Topology"
            className="block font-display text-display leading-display tracking-display text-ink"
          />
        </ShellArea>
        <ShellArea placement="full" className="mt-[var(--space-block)]">
          {nodes.length === 0 ? (
            <p data-slot="empty" className="font-mono text-meta uppercase tracking-mono text-ash">
              NO ENTRIES
            </p>
          ) : (
            <MindGraph nodes={nodes} />
          )}
        </ShellArea>
      </Shell>
    </Window>
  )
}
