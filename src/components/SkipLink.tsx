/**
 * The keyboard bypass (PLAN.md Step 2): the first element in `<body>` flow,
 * rendered by RootLayout ahead of everything else, jumping straight to
 * `<main id="main">`.
 *
 * Visually hidden until it receives focus — the standard `sr-only` /
 * `focus:not-sr-only` pattern — then it appears as chrome, fixed at the gutter
 * above every layer (z-order: SkipLink 60 > GrainOverlay 50 > wipe 40 > Nav 30).
 *
 * `fixed!` carries the important modifier on purpose: `not-sr-only` restores
 * `position: static`, and at equal focus-variant specificity the utility order
 * is not something a skip link should depend on. The placement is part of the
 * contract, so it wins outright.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only fixed! top-4 left-[var(--gutter)] z-[60] border border-rule bg-paper px-4 py-2 font-mono text-meta uppercase tracking-mono text-ink"
    >
      SKIP TO CONTENT
    </a>
  )
}
