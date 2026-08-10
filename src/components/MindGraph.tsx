import { useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { m, useReducedMotion } from 'motion/react'
import type { MindNode } from '@/content/types'
import { MD, useMediaQuery } from '@/lib/media-query'
import { dur, ease, stagger } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/** Everything outside the emphasised neighbourhood fades to this (DESIGN 5.4). */
const DIM = 0.22

/**
 * Edge hairline, in viewBox units. The viewBox is 100 units across a canvas that
 * is `min(100%, 64rem)` wide, so across every width the canvas actually renders
 * — roughly 700px at `md` up to the 1024px cap — 0.12 units lands between 0.85px
 * and 1.25px. `vector-effect: non-scaling-stroke` would be exactly 1px, but it
 * redefines the coordinate space that `pathLength`'s dash math normalises the
 * draw against, so the size is expressed in the viewBox instead.
 */
const EDGE_STROKE = 0.12

/**
 * Arrow keys, as an offset through the node list. Both axes move focus because
 * the graph is two-dimensional and its coordinates are content, not a layout a
 * visitor can predict: a directional search would send focus somewhere only the
 * CMS knows about, while one wrapping order is learnable in two presses.
 */
const FOCUS_STEP: Record<string, number | undefined> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
}

interface Edge {
  /** Stable key for the undirected pair; each pair is drawn exactly once. */
  id: string
  from: MindNode
  to: MindNode
}

/**
 * Validates the graph before anything is drawn.
 *
 * A connection becomes an edge only when both endpoints exist. A connection
 * pointing at a slug that is not in the set is a content error — `content:pull`
 * warns about it, and drawing it here would mean inventing a node to hang it
 * on. Connections are undirected, so `a → b` and `b → a` are one hairline; a
 * self-link has no geometry at all.
 *
 * `neighbours` is derived from the same validated pairs rather than from the raw
 * `connections` arrays, so emphasis can never highlight a node the graph does
 * not draw an edge to.
 */
function buildGraph(nodes: readonly MindNode[]) {
  const bySlug = new Map<string, MindNode>(nodes.map((node) => [node.slug, node]))
  const neighbours = new Map<string, Set<string>>(
    nodes.map((node) => [node.slug, new Set<string>()]),
  )
  const edges: Edge[] = []
  const drawn = new Set<string>()

  for (const node of nodes) {
    for (const slug of node.connections) {
      const target = bySlug.get(slug)
      if (!target || target.slug === node.slug) continue

      neighbours.get(node.slug)?.add(target.slug)
      neighbours.get(target.slug)?.add(node.slug)

      const id =
        node.slug < target.slug ? `${node.slug}|${target.slug}` : `${target.slug}|${node.slug}`
      if (drawn.has(id)) continue

      drawn.add(id)
      edges.push({ id, from: node, to: target })
    }
  }

  return { edges, neighbours }
}

/**
 * TOPOLOGY's node graph (PLAN.md Step 7, DESIGN 5.4) — the literal answer to "how
 * my brain works", and the one page whose composition is a diagram.
 *
 * One visible, accessible control per node, and never two: the canvas and the
 * ordered list are alternatives chosen by `useMediaQuery(MD)`, not two copies of
 * the same buttons with one of them hidden. That is why the breakpoint is read
 * in JS at all — a CSS-only swap would leave a duplicate set of controls in the
 * accessibility tree at every width.
 *
 * Positions are CMS coordinates in the unit square, so layout is deterministic:
 * there is no force simulation, no solver, and no measurement pass. The SVG only
 * ever holds edges — it is decoration over buttons that already carry the same
 * relationships — so it is hidden from assistive technology entirely.
 */
export function MindGraph({ nodes }: { nodes: readonly MindNode[] }) {
  const reduced = useReducedMotion() ?? false
  const wide = useMediaQuery(MD)
  const { edges, neighbours } = useMemo(() => buildGraph(nodes), [nodes])

  /** Pointer and keyboard state stay separate so one input cannot erase the other. */
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  /** Keyboard focus wins when a pointer happens to be over another node. */
  const active = focused ?? hovered
  /**
   * What the Sheet describes, and whether it is showing. They are separate
   * because the node has to outlive the close: Radix keeps the panel mounted
   * while it animates out, and a `selected` cleared on dismissal would slide an
   * empty panel off the screen.
   */
  const [selected, setSelected] = useState<MindNode | null>(null)
  const [open, setOpen] = useState(false)

  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  /**
   * The node button that opened the Sheet, and therefore the button focus has
   * to come back to. Radix's modal content preventDefaults its focus scope's
   * own restore and focuses its `DialogTrigger` instead; a graph has no single
   * trigger — every node opens the same panel — so the return target is named
   * here or it is lost to `<body>`.
   */
  const invoker = useRef<HTMLButtonElement | null>(null)
  /** The same node's index survives a canvas/list breakpoint swap. */
  const invokerIndex = useRef<number | null>(null)
  const connectionsLabel = useId()

  // Two nodes is the minimum that can have an edge; below that a square canvas
  // would be an empty field with a pill in it, so the list is the whole graph.
  const onCanvas = wide && nodes.length >= 2

  const activeNeighbours = active === null ? undefined : neighbours.get(active)
  const inNeighbourhood = (slug: string) =>
    slug === active || (activeNeighbours?.has(slug) ?? false)

  // The Sheet's connected-node buttons: CMS order, filtered through the
  // validated pairs, so they are the same relationships the canvas drew in the
  // same sequence the list uses.
  const connected = selected
    ? nodes.filter((node) => neighbours.get(selected.slug)?.has(node.slug))
    : []

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = FOCUS_STEP[event.key]
    if (step === undefined) return

    // Scoped to the four handled keys, so Tab, Enter, Space and the paging keys
    // keep their native behaviour and the page still scrolls with the keyboard.
    event.preventDefault()
    buttons.current[(index + step + nodes.length) % nodes.length]?.focus()
  }

  // Opening and swapping are different acts: a node button opens the Sheet, a
  // connection inside it only changes which node the open Sheet is describing.
  function show(node: MindNode, from?: HTMLButtonElement, index?: number) {
    if (from) {
      invoker.current = from
      invokerIndex.current = index ?? null
    }
    setSelected(node)
    setOpen(true)
  }

  function nodeProps(node: MindNode, index: number) {
    return {
      type: 'button' as const,
      ref: (element: HTMLButtonElement | null) => {
        buttons.current[index] = element
      },
      'data-slot': 'mind-node',
      'data-slug': node.slug,
      // The visible label is upper-cased by CSS; naming the button from the
      // authored title keeps the accessibility tree in the owner's casing.
      'aria-label': node.title,
      'aria-haspopup': 'dialog' as const,
      onClick: (event: MouseEvent<HTMLButtonElement>) => show(node, event.currentTarget, index),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => moveFocus(event, index),
    }
  }

  return (
    <>
      {onCanvas ? (
        <div
          data-slot="mind-canvas"
          // Pushed right of the display line it sits under: the window's
          // composition is the offset between the two, not a centred diagram.
          className="relative aspect-square w-[min(100%,64rem)] md:ml-auto"
        >
          <svg
            data-slot="mind-edges"
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {edges.map((edge) => {
              const opacity =
                active === null || edge.from.slug === active || edge.to.slug === active ? 1 : DIM

              return (
                <m.line
                  key={edge.id}
                  x1={edge.from.x * 100}
                  y1={edge.from.y * 100}
                  x2={edge.to.x * 100}
                  y2={edge.to.y * 100}
                  strokeWidth={EDGE_STROKE}
                  className="stroke-rule"
                  // Reduced motion takes the drawn line as its first paint and
                  // dims through `style`, so emphasis is a re-render rather
                  // than an animation with its duration collapsed.
                  initial={reduced ? false : { pathLength: 0 }}
                  style={reduced ? { opacity } : undefined}
                  animate={reduced ? undefined : { pathLength: 1, opacity }}
                  transition={{
                    pathLength: { duration: dur.lg, ease: ease.out },
                    opacity: { duration: dur.xs, ease: ease.out },
                  }}
                />
              )
            })}
          </svg>

          {nodes.map((node, index) => {
            const emphasised = active !== null && inNeighbourhood(node.slug)
            const opacity = active === null || emphasised ? 1 : DIM
            // Percentages resolve against the pill itself, so it centres on its
            // own coordinate. The translation belongs to motion rather than to
            // `-translate-x-1/2`, because motion owns this element's `transform`
            // and the scale-in would otherwise overwrite the Tailwind offset.
            const place = {
              left: `${node.x * 100}%`,
              top: `${node.y * 100}%`,
              x: '-50%',
              y: '-50%',
            }

            return (
              <m.button
                key={node.slug}
                {...nodeProps(node, index)}
                onPointerEnter={() => setHovered(node.slug)}
                onPointerLeave={() =>
                  setHovered((current) => (current === node.slug ? null : current))
                }
                onFocus={() => setFocused(node.slug)}
                onBlur={() =>
                  setFocused((current) => (current === node.slug ? null : current))
                }
                className={cn(
                  'absolute flex min-h-11 min-w-11 max-w-[40%] items-center justify-center rounded-full border bg-paper px-4 font-mono text-meta uppercase tracking-mono',
                  emphasised ? 'border-accent text-ink' : 'border-rule text-ash',
                )}
                style={reduced ? { ...place, opacity } : place}
                // The nodes land on lines that have already been drawn: at
                // `dur.md` an `ease.out` `dur.lg` draw is all but complete, so
                // the sequence reads as edges-then-nodes without a dead pause.
                initial={reduced ? false : { scale: 0.6 }}
                animate={reduced ? undefined : { scale: 1, opacity }}
                transition={{
                  scale: { duration: dur.sm, ease: ease.out, delay: dur.md + index * stagger },
                  opacity: { duration: dur.xs, ease: ease.out },
                }}
              >
                <span className="min-w-0 truncate">{node.title}</span>
              </m.button>
            )
          })}
        </div>
      ) : (
        <ol data-slot="mind-list" className="max-w-[var(--measure)] border-t border-rule">
          {nodes.map((node, index) => (
            <li key={node.slug} className="border-b border-rule">
              <button
                {...nodeProps(node, index)}
                className="flex min-h-11 w-full items-center gap-4 py-2 text-left font-mono text-meta uppercase tracking-mono text-ash"
              >
                <span className="shrink-0 text-eyebrow tracking-eyebrow">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 truncate text-ink">{node.title}</span>
                <span className="ml-auto shrink-0">{node.kind}</span>
              </button>
            </li>
          ))}
        </ol>
      )}

      {/*
       * Controlled by `open` alone and never unmounted, so a connection swap
       * changes the panel's content without disturbing the return target: the
       * node button that opened it keeps focus on close, through any number of
       * swaps.
       */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          className="overflow-y-auto"
          onCloseAutoFocus={(event) => {
            const from = invoker.current
            const index = invokerIndex.current
            // Switching canvas ↔ list retires the original element, but the
            // same authored node has a live control at the same CMS index.
            const target = from?.isConnected
              ? from
              : index === null
                ? null
                : buttons.current[index]
            if (!target?.isConnected) return

            event.preventDefault()
            target.focus()
          }}
        >
          {selected && (
            <>
              {/* pr clears the 44px close button the Sheet places top-right */}
              <SheetHeader className="pr-14">
                <SheetTitle>{selected.title}</SheetTitle>
                <SheetDescription>{selected.kind}</SheetDescription>
              </SheetHeader>
              {/* px matches the padding SheetHeader sets above it */}
              <div className="px-4 pb-4">
                <p className="text-body text-ink">{selected.body}</p>
                {/* The panel keeps the Sheet's own scale, not the page's: at
                    384px wide, `--space-block` would open a section-sized gap. */}
                <p
                  id={connectionsLabel}
                  className="mt-8 font-mono text-eyebrow uppercase tracking-eyebrow text-ash"
                >
                  CONNECTED
                </p>
                <div className="mt-4">
                  {connected.length === 0 ? (
                    <p
                      data-slot="empty"
                      className="font-mono text-meta uppercase tracking-mono text-ash"
                    >
                      NO ENTRIES
                    </p>
                  ) : (
                    <ul aria-labelledby={connectionsLabel} className="flex flex-wrap gap-2">
                      {connected.map((node) => (
                        <li key={node.slug}>
                          <Button
                            type="button"
                            variant="pill"
                            data-slot="mind-connection"
                            data-slug={node.slug}
                            aria-label={node.title}
                            onClick={() => setSelected(node)}
                          >
                            {node.title}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
