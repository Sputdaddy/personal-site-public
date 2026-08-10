import type { JSX } from 'react'

import { ProjectRail } from '@/components/ProjectRail'
import { RevealText } from '@/components/RevealText'
import { ScrollCue } from '@/components/ScrollCue'
import { Shell, ShellArea } from '@/components/Shell'
import { Window } from '@/components/Window'
import { projects } from '@/content'

/**
 * PRACTICE — linear, structured thinking (PLAN Step 6, DESIGN 5.2).
 *
 * The heading opens hard left and the work travels sideways beneath it: the
 * page reads as one continuous line of practice rather than a list of jobs.
 * Everything below the heading belongs to `ProjectRail`, which owns both the
 * rail and the stack it falls back to.
 */
export function Component(): JSX.Element {
  const hasProjects = projects.length > 0

  return (
    <Window path="/work">
      <Shell>
        <ShellArea placement="primary">
          <RevealText
            as="h1"
            text="Practice"
            className="block font-display text-display leading-display tracking-display text-ink"
          />
          <div className="mt-[calc(var(--text-display)*0.5)]">
            {hasProjects ? (
              // The cue is an invitation, not decoration: with no projects
              // there is nothing below the fold for it to point at.
              <ScrollCue />
            ) : (
              <p
                data-slot="empty"
                className="font-mono text-meta uppercase tracking-mono text-ash"
              >
                NO ENTRIES
              </p>
            )}
          </div>
        </ShellArea>
      </Shell>
      {hasProjects ? <ProjectRail projects={projects} /> : null}
    </Window>
  )
}
