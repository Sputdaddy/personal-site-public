import { useCallback, useEffect, useRef, useState } from 'react'
import { m, useReducedMotion, useScroll, useTransform } from 'motion/react'

import { Shell, ShellArea } from '@/components/Shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Project } from '@/content/types'
import { MD, useMediaQuery } from '@/lib/media-query'
import { safeHref } from '@/lib/url'
import { cn } from '@/lib/utils'

/**
 * One reading of the rail's geometry.
 *
 * The viewport is recorded alongside the travel because both of the rail's
 * decisions are relative to it: the section's scroll length is built from
 * `height`, and `width` is what the next resize is compared against.
 */
interface Metrics {
  /** Travel from the track's rest position to its final one, in px. */
  distance: number
  width: number
  height: number
  /** Whether every panel can be read inside one sticky viewport. */
  fitsHeight: boolean
}

function read(track: HTMLElement): Metrics {
  let fitsHeight = true
  for (const panel of track.children) {
    if (panel instanceof HTMLElement && panel.offsetHeight > window.innerHeight) {
      fitsHeight = false
      break
    }
  }

  return {
    distance: Math.max(track.scrollWidth - window.innerWidth, 0),
    width: window.innerWidth,
    height: window.innerHeight,
    fitsHeight,
  }
}

/**
 * One project, identical in both compositions — the rail moves panels, it does
 * not rewrite them. Only the width differs: a fixed column while the panels
 * travel sideways, the full measure of the grid area once they stack.
 */
function Panel({ project, railed }: { project: Project; railed: boolean }) {
  // Only a safe href is a link: an unsafe one drops the VIEW PROJECT
  // affordance entirely rather than rendering an executable anchor.
  const href = safeHref(project.href ?? '')

  return (
    <article
      data-slot="project-panel"
      className={cn(
        'flex shrink-0 flex-col border-t border-rule pt-6',
        railed ? 'w-[clamp(24rem,52vw,44rem)]' : 'w-full',
      )}
    >
      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-meta uppercase tracking-mono">
        <span className="text-ash">{project.period}</span>
        <span className="text-ink">{project.org}</span>
      </p>
      {/* The panel's rhythm is the page's rhythm one step down: the same
          ratios, measured against the heading size the panel actually uses. */}
      <h2 className="mt-[calc(var(--text-h3)*0.4)] font-display text-h3 leading-h2 text-ink">
        {project.title}
      </h2>
      <p className="mt-[calc(var(--text-h3)*0.4)] max-w-[var(--measure)] text-body text-ink">
        {project.summary}
      </p>
      {project.impact.length > 0 && (
        <ol className="mt-[calc(var(--text-h3)*0.5)] flex list-none flex-col gap-3">
          {project.impact.map((item, index) => (
            <li key={item} className="flex items-baseline gap-3">
              {/* The `<ol>` already tells assistive technology the order; the
                  printed numeral is the typographic half of the same fact. */}
              <span
                aria-hidden="true"
                className="font-mono text-meta tabular-nums tracking-mono text-ash"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="max-w-[var(--measure)] text-body text-ink">{item}</span>
            </li>
          ))}
        </ol>
      )}
      {project.stack.length > 0 && (
        <ul className="mt-[calc(var(--text-h3)*0.5)] flex list-none flex-wrap gap-2">
          {project.stack.map((entry) => (
            <li key={entry}>
              <Badge
                variant="outline"
                className="font-mono text-meta uppercase tracking-mono text-ash"
              >
                {entry}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {href ? (
        <div className="mt-[calc(var(--text-h3)*0.6)]">
          <Button variant="pill" asChild>
            {/* Every panel prints the same label, so the name is extended
                rather than replaced: the visible text stays inside it. */}
            <a href={href} aria-label={`VIEW PROJECT — ${project.title}`}>
              VIEW PROJECT
            </a>
          </Button>
        </div>
      ) : null}
    </article>
  )
}

/**
 * PRACTICE's horizontal rail (PLAN Step 6, DESIGN 5.2).
 *
 * The section is as tall as one viewport plus the track's overhang; its sticky
 * child holds that viewport still while the section scrolls past, and the
 * track's `x` maps that progress onto the overhang exactly. The sticky element
 * is the one that clips — an `overflow-hidden` ancestor would silently kill
 * stickiness instead.
 *
 * `scrollWidth` is only meaningful while the panels are laid out in a row, so
 * the row is also what an unmeasured rail renders: the track's ref callback
 * reads it during the commit and settles the mode before anything is painted.
 * That is what lets the fallback be a genuine vertical stack rather than a
 * one-way latch — the row can always be mounted again and measured again.
 */
export function ProjectRail({ projects }: { projects: Project[] }) {
  const reduced = useReducedMotion() ?? false
  const wide = useMediaQuery(MD)
  // Neither of these depends on layout, so the rail's eligibility never
  // deadlocks on a measurement it cannot take.
  const allowed = wide && !reduced

  const section = useRef<HTMLElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [track, setTrack] = useState<HTMLDivElement | null>(null)
  const [metrics, setMetrics] = useState<Metrics | null>(null)

  const travelling =
    allowed && metrics !== null && metrics.distance > 0 && metrics.fitsHeight
  const row =
    allowed && (metrics === null || (metrics.distance > 0 && metrics.fitsHeight))
  const distance = metrics === null ? 0 : metrics.distance
  const height = metrics === null ? 0 : metrics.height + metrics.distance

  // Progress runs 0 → 1 across exactly the span the sticky child is pinned for.
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance])

  // A ref callback runs inside the commit, before the browser paints, so the
  // row the rail has to see in order to measure itself is read and resolved
  // without ever being shown. Measuring here rather than in an effect also
  // ties every reading to the node that was mounted: a composition change
  // remounts the track, which is exactly when a stale reading must be
  // replaced.
  const mountRow = useCallback((node: HTMLDivElement | null) => {
    setTrack(node)
    if (node !== null) setMetrics(read(node))
  }, [])

  useEffect(() => {
    if (track === null) return

    const remeasure = () => {
      const next = read(track)
      setMetrics((current) => {
        if (current === null) return current
        // A row measures itself, so its reading is taken as it stands.
        // Dropping back to the probe from here would collapse the section's
        // height for a layout pass and the browser would clamp away the very
        // scroll position the rail is mapping.
        if (row) {
          const same =
            current.distance === next.distance &&
            current.width === next.width &&
            current.height === next.height &&
            current.fitsHeight === next.fitsHeight
          return same ? current : next
        }
        // A column cannot answer whether a row would overflow. A narrower
        // viewport can create horizontal travel, and a taller viewport can
        // make previously clipped panels fit. Either change remounts the probe.
        return next.width < current.width || next.height > current.height ? null : current
      })
    }

    const observer = new ResizeObserver(remeasure)
    observer.observe(track)
    window.addEventListener('resize', remeasure)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', remeasure)
    }
  }, [row, track])

  useEffect(() => {
    const node = viewport.current
    const frame = section.current
    if (!travelling || node === null || frame === null) return

    // A clipped box is still a scroll container: the browser scrolls it to
    // reveal a focused panel, sliding the whole layer out from under the
    // transform. The rail owns this axis, so the box is pinned at its origin.
    const pin = () => {
      node.scrollLeft = 0
      node.scrollTop = 0
    }

    const follow = (event: FocusEvent) => {
      pin()

      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const panel = target.closest<HTMLElement>('[data-slot="project-panel"]')
      if (panel === null) return

      const box = panel.getBoundingClientRect()
      // Moving between two controls inside a panel that is already on screen
      // must not drag the page along with the caret.
      if (box.left >= 0 && box.right <= window.innerWidth) return

      // The track sits at `-progress × distance`, so a panel resting at
      // `offsetLeft` reaches the left edge at exactly that many pixels of
      // vertical scroll past the section's top.
      const travelled = Math.min(panel.offsetLeft, distance)
      const top = frame.getBoundingClientRect().top + window.scrollY + travelled
      window.scrollTo({ top, behavior: 'smooth' })
    }

    node.addEventListener('focusin', follow)
    node.addEventListener('scroll', pin)
    return () => {
      node.removeEventListener('focusin', follow)
      node.removeEventListener('scroll', pin)
    }
  }, [travelling, distance])

  if (!row) {
    return (
      <section
        ref={section}
        data-slot="rail"
        data-rail-mode="stack"
        className="mt-[var(--space-section)]"
      >
        <Shell>
          <ShellArea placement="primary">
            {/* Tracked in both compositions: the resize listener needs a live
                node to decide whether a row would overflow the viewport it
                now has. The column is never measured — only the row is. */}
            <div
              ref={setTrack}
              data-slot="rail-track"
              className="flex flex-col gap-[var(--space-block)]"
            >
              {projects.map((project) => (
                <Panel key={project.slug} project={project} railed={false} />
              ))}
            </div>
          </ShellArea>
          {/* Nothing travels here, so the rule reports nothing — it stays as
              the hairline that closes the section, at rest. */}
          <ShellArea placement="full" className="mt-[var(--space-block)]">
            <div aria-hidden="true" data-slot="rail-progress" className="h-px w-full bg-rule" />
          </ShellArea>
        </Shell>
      </section>
    )
  }

  return (
    <section
      ref={section}
      data-slot="rail"
      data-rail-mode={travelling ? 'rail' : 'stack'}
      className="mt-[var(--space-section)]"
      style={travelling ? { height } : undefined}
    >
      <div ref={viewport} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* `w-max` sizes the track to its panels, so `scrollWidth` is the
            track's own width rather than a clipped parent's — and it is also
            why the track is taken out of flow. In flow, that max-content width
            becomes the automatic minimum size of the page's grid item: the
            column stretches past the viewport, `Shell` re-centres inside it and
            the whole window slides right while the document scrolls sideways.
            Out of flow the width is still measurable but sizes nothing. The
            trailing gutter keeps the last panel off the frame at full travel. */}
        <m.div
          ref={mountRow}
          data-slot="rail-track"
          className="absolute inset-y-0 left-0 flex w-max items-center gap-[var(--space-block)] px-[var(--gutter)]"
          style={travelling ? { x } : undefined}
        >
          {projects.map((project) => (
            <Panel key={project.slug} project={project} railed />
          ))}
        </m.div>
        <m.div
          aria-hidden="true"
          data-slot="rail-progress"
          className="absolute inset-x-0 bottom-0 h-px origin-left bg-rule"
          style={travelling ? { scaleX: scrollYProgress } : undefined}
        />
      </div>
    </section>
  )
}
