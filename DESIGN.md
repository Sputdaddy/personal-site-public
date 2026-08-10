# Design & UI Build Guide — Personal Site ("Five Windows")

**Status:** Working document for implementation agents. Documentation only — it specifies the design and build, it does not implement.
**Authority:** `PLAN.md` is the contract, `PHASING.md` is the sequence and gate law, this guide is the design/build detail. This guide may elaborate on the plan but never contradict it; on any conflict, `PLAN.md` wins and this guide must be corrected.
**Convention:** `[DECISION]` marks a detail the plan does not specify and this guide chooses. Every `[DECISION]` is reviewable by the owner before or during the phase that uses it. Everything else is plan-verbatim.

## How to use this guide

1. **Read the contract first.** This guide assumes you know `PLAN.md` (design system, primitives, page specs, verification) and `PHASING.md` (five phases, gates, owner inputs). It does not repeat them wholesale; it compiles them into buildable form and fills the gaps.
2. **Build in phase order.** Section 8 maps every design task to its phase. Never pull later-phase scope forward; never leave an earlier gate red.
3. **Honor the bans.** Section 10 is non-negotiable and is enforced by `check-bans.mjs` at Phase 5 — treat it as active from Phase 1.
4. **Every animation reads from `src/lib/motion.ts`.** No inline timing literals anywhere (components, layouts, pages). The named exports are part of the design contract (Section 3.1).
5. **Content flows through `src/content/index.ts` only.** No page, layout, or component may hardcode identity, copy, or links. The one exception is structural UI labels (`MENU`, `SCROLL`, `COPIED`, `NO ENTRIES`, window names) which are UI chrome, not content.

---

## 1. Design concept

The site is **five windows** — `INDEX`, `PRACTICE`, `CURIOSITY`, `TOPOLOGY`, `REACH` — each a distinct layout logic, all sharing one type/grid/palette/motion system. The visitor goal is **understanding, not conversion**: exploration is the primary action, so there is no persistent "hire me" funnel, no repeated contact CTA, no sticky conversion device. Contact is one equal window.

**Art direction.** Light warm paper (`--color-paper`), near-black ink (`--color-ink`), ash secondary text, one restrained red-orange accent, hairline rules. High-contrast serif display (Instrument Serif) for names and titles; Space Grotesk for body; JetBrains Mono for all UI/meta/eyebrows. Flat fills only — depth comes from hairlines, overlap, occlusion, and a barely-there film grain, never from gradients or imagery. Motion is expressive but disciplined: a route wipe plus exactly one signature structural interaction per page.

**Craft benchmark, not visual target.** The *measured* type scale, spacing rhythm, and three named motion devices (occlusion, condense-on-scroll, scroll cue) were calibrated against private design references that are not part of this repository; the resulting thresholds in Section 9 are the standard. Purple gradients, AI/stock hero art, floating pill navs, and centered heroes are banned — do not reintroduce them "to match a reference."

**The five compositions at a glance:**

| Window | Route | Thinking mode shown | Signature interaction |
|---|---|---|---|
| INDEX | `/` | masthead | name occlusion behind the NOW slab (parallax) |
| PRACTICE | `/work` | linear/structured | horizontal rail driven by vertical scroll |
| CURIOSITY | `/play` | associative | dense asymmetric grid with tilt/parallax cards |
| TOPOLOGY | `/mind` | networked | interactive node graph |
| REACH | `/contact` | spare/direct | email scramble reveal + copy |

---

## 2. Visual language

### 2.1 Palette & themes

Single `@theme` block in `src/styles/app.css`. shadcn's generated variable *names* (`--background`, `--foreground`, `--primary`, `--border`, `--ring`, …) are kept and their *values* overwritten from this palette — never maintain a parallel color set.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--color-ink` | `oklch(0.17 0.010 60)` | `oklch(0.960 0.012 85)` | primary text, solid slabs, dark surfaces |
| `--color-paper` | `oklch(0.960 0.012 85)` | `oklch(0.17 0.010 60)` | background, wipe panel, nav fill |
| `--color-ash` | `oklch(0.44 0.012 70)` | `oklch(0.72 0.012 70)` | secondary text, eyebrows, meta |
| `--color-accent` | `oklch(0.46 0.190 35)` | `oklch(0.76 0.150 45)` | the single accent: hover fills, focus rings, active emphasis |
| `--color-rule` | `oklch(0.82 0.010 80)` | `oklch(0.36 0.010 80)` | hairlines, borders, frame edges |

Theme rules:
- **First visit renders light.** OS color preference is never consulted. A footer toggle persists `window-theme`; `public/theme-init.js` (blocking external head script, no inline-script CSP exception) applies the stored `.dark` class before CSS loads.
- Text/indicator colors must hold **≥ 4.5:1** against their theme background in *both* themes — verify in axe, do not trust nominal OKLCH values.
- Flat fills only. Zero authored `linear-gradient` / `radial-gradient`. Depth = rules, accent, overlap, grain.

### 2.2 Typography

| Role | Face | Tokens |
|---|---|---|
| Display (names, page titles) | Instrument Serif (400, +400 italic) | `--font-display`, `--text-display`, `--leading-display` 0.90, `--tracking-display` -0.015em |
| Body | Space Grotesk Variable | `--font-sans`, `--text-body`, `--text-lede` |
| UI / meta / eyebrows / labels | JetBrains Mono Variable | `--font-mono`, `--text-eyebrow`/`--text-meta`, `--tracking-mono` 0.22em, `--tracking-eyebrow` 0.28em |

Full scale (verbatim):

| Token | Value |
|---|---|
| `--text-eyebrow` | `clamp(0.625rem, 0.60rem + 0.12vw, 0.72rem)` |
| `--text-meta` | `clamp(0.6875rem, 0.66rem + 0.14vw, 0.78rem)` |
| `--text-body` | `clamp(1rem, 0.95rem + 0.25vw, 1.15rem)` |
| `--text-lede` | `clamp(1.25rem, 1.05rem + 0.9vw, 1.75rem)` |
| `--text-h3` | `clamp(1.6rem, 1.2rem + 1.7vw, 2.6rem)` |
| `--text-h2` | `clamp(2.2rem, 1.3rem + 3.6vw, 4.4rem)` |
| `--text-display` | `clamp(3.2rem, 0.6rem + 10.5vw, 11rem)` |

Supporting tokens: `--leading-h2: 1.02`, `--space-section: clamp(6rem, 3rem + 11vw, 14rem)`, `--space-block: clamp(2rem, 1.2rem + 3.2vw, 4.5rem)`, `--gutter: clamp(1.25rem, 0.6rem + 2.6vw, 4rem)`, `--measure: 62ch`.

Usage rules:
- **Exactly one `<h1>` per route**: the display name on `/`, otherwise the visible page title. Never promote the eyebrow.
- Display type for names/titles only; body and lede in sans; everything chrome-like (eyebrows, meta, buttons, nav, labels, panel label) in mono uppercase with `--tracking-mono`.
- The display/body ratio at ≥768px must sit in **5:1–10:1** (tokens land ≈8.5:1 at 1440px). Mobile deliberately falls below the band.
- Instrument Serif ascenders/descenders must never clip at `--leading-display: 0.90` — every text mask gets `0.08em` block padding with matching negative margin.

### 2.3 Layout system

- `Shell.tsx` is the asymmetric grid: **12 columns**, `--gutter` padding, `max-width: 1440px`, content placed `col-start-1 col-span-8` or `col-start-4 col-span-9`.
- **Anti-centering law:** nothing uses `mx-auto text-center` as a page-level layout. Every page's primary axis is off-center. The only centered element in the system is the transition panel's route label.
- Spacing rhythm (measured): eyebrow→display ≈ `0.35×` display size; display→lede ≈ `0.5×`; lede→body ≈ `0.4×`; body→actions ≈ `0.6×`. Section-to-section ≈ **3×** the largest intra-block interval (`--space-block`:`--space-section` ≈ 1:3).
- Split layouts (headings left / body right) follow a measured ≈ 1:1.4 ratio.
- Breakpoint: `md` (Tailwind default). Desktop and mobile are *different compositions*, not squeezed versions of each other.

### 2.4 Texture & depth

- `GrainOverlay.tsx` — fixed, `pointer-events-none`, `z-50`; inline SVG `feTurbulence baseFrequency="0.82" numOctaves="3"` rendered once into a data URI; `opacity: 0.035`; `mix-blend-mode: multiply` (light) / `screen` (dark). This is the texture layer that replaces stock imagery.
- Depth devices, in order of preference: hairline rules, solid slab overlap (occlusion), parallax translation, grain. Gradients and photography are not depth devices.

---

## 3. Motion language

### 3.1 Tokens — `src/lib/motion.ts`

```ts
export const ease = { out: [0.16, 1, 0.3, 1], inOut: [0.65, 0, 0.35, 1] } as const;
export const dur  = { xs: 0.18, sm: 0.32, md: 0.56, lg: 0.9 } as const;
export const spring = { soft: { type: 'spring', stiffness: 220, damping: 30, mass: 0.9 } } as const;
export const stagger = 0.06;
```

Plus **named exports** for every specified timing so no literal appears in consuming code:

| Export | Value | Consumed by |
|---|---|---|
| route wipe duration | `0.42s` (`ease.inOut`) | RootLayout exit + enter |
| route crossfade | `0.15s` | RootLayout under reduced motion |
| frame-edge delay | `40ms` | WindowFrame edge draw stagger |
| ScrollCue loop | `1.8s` | ScrollCue tick |
| email scramble | `900ms` | /contact scramble |
| copy feedback | `1.6s` | /contact COPIED |

### 3.2 Route transition (the shared signature)

Exit: a solid `--paper` panel wipes **up from the bottom** (`clipPath` inset bottom 100%→0) over 0.42s `ease.inOut`; the departing window's name is centered in it — mono uppercase, `--tracking-mono`. Enter: the panel continues up and off (inset top 0→100%) over 0.42s while page content runs its own reveal. Under reduced motion this collapses to a 0.15s opacity crossfade, no panel. The panel and label are `aria-hidden="true"`; screen readers announce only the new page heading. On every pathname change, `window.scrollTo({ top: 0, behavior: 'auto' })` fires before the entering page reveals.

### 3.3 Per-device motion

| Device | Animation | Tokens | Reduced motion |
|---|---|---|---|
| RevealText | masked lines `y: 110% → 0`, staggered | `dur.md`, `ease.out`, `stagger` | final text immediately |
| WindowFrame | four edges draw in from the corner (`scaleX`/`scaleY` 0→1), 40ms apart | `dur.lg`, `ease.out` | edges present instantly |
| Reveal | fade + `y: 24px → 0` on scroll into view | `once: true`, margin `-12% 0px` | no transform |
| ScrollCue | 1×28px tick `scaleY` 0→1 loop from top | 1.8s, `ease.inOut` | static tick, no loop |
| Nav underline | `::after` `scaleX(0→1)` on active route | `dur.sm`, `ease.out` | static underline |
| OccludedType | background `y: 0 → -40px`, foreground `y: 0 → -96px` on scroll | `useScroll` | both layers static — **overlap must remain** so the composition still reads layered |
| Magnetic | child translates up to 8px toward cursor within 120px radius | `useMotionValue` + `useSpring(spring.soft)` | no-op (and no-op on `pointer: coarse`) |
| MindGraph | edges draw, then nodes scale in; hover/focus emphasis | per node | complete instantly, emphasis instant |
| Work rail | sticky section translates `x: 0 → -scrollDistance` with scroll | progress-mapped | vertical stack (no rail) |
| Play cards | fine-pointer tilt + scroll parallax (anchor cards only) | `spring.soft` tilt | none |
| Contact scramble | characters resolve left-to-right | 900ms | final value on first paint |

**Rules:** `ease.out` settles — no bounce, no overshoot. `spring.soft` is reserved for pointer-tracked motion only. Every animation and transition imports its timing; no magic numbers.

### 3.4 Reduced-motion contract

`MotionProvider.tsx` wraps the app in `<LazyMotion features={domAnimation} strict>` (pages must use `m.*`, never `motion.*`), reads `useReducedMotion()`, sets `document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'`, and exposes `useMotionMode()`. A companion CSS rule zeroes all transition/animation durations under `[data-motion="reduced"]`. **`[data-motion="reduced"]` is the observable contract asserted by verification** — reduced motion must never remove *behavior* (scramble result, copy, focus, keyboard nav all stay; only animation goes).

---

## 4. Shared UI inventory

All in `src/components/` unless noted. Every CTA is `<Button variant="pill">`; links use `asChild`; the filled default variant is never rendered.

| Component | Design spec | Notes |
|---|---|---|
| `SkipLink` | visually hidden until focused; jumps to `#main` | first element in `<body>` flow |
| `Nav` | top-pinned, left-aligned. `md`+: name hard-left, five mono window links hard-right, full-bleed hairline beneath. Past 96px scroll: name condenses to monogram `[DECISION]` = first character of `profile.name`, bar gains 92%-opaque `--color-paper` fill. Below `md`: monogram + mono `MENU` button (44×44 target) → shadcn `Sheet` from right, left-aligned **numbered** list `[DECISION]` = `01`–`05` mono numerals matching window numbers; selecting closes before navigating; Escape/outside-click close; Radix restores focus to `MENU`. `aria-current="page"` on active link; no `layoutId` (domAnimation has no layout features) | active underline via `::after`, `dur.sm`/`ease.out` |
| `Footer` | sparse left-aligned mono colophon: `© <year> <profile.name>` left, theme toggle right. No nav repetition, no social links (they live on /contact) | theme toggle `[DECISION]`: pill button with lucide `Sun`/`Moon`, stroke 1.25, 20px; persists `window-theme` |
| `GrainOverlay` | see 2.4 | |
| `MotionProvider` | see 3.4 | |
| `Shell` | asymmetric 12-col grid, `--gutter`, 1440px max | placement variants only |
| `WindowFrame` | 1px `--color-rule` inset border; four edges draw in (40ms apart); two-digit window index top-right — the **same `nn` the page's Eyebrow shows**; never prints the window name | every page is wrapped in it |
| `Eyebrow` | mono uppercase, `--text-eyebrow`, `--tracking-eyebrow`, `--color-ash`; renders `WINDOW <nn> — <NAME>` directly above the display line at `0.35×` display-size clearance | the type-contrast bar; never promoted to heading |
| `RevealText` | props `as`, `text`, `delay`; splits on `\n`; masked lines (0.08em padding / negative margin) animate `y: 110% → 0` | see 3.3 |
| `Reveal` | scroll-into-view fade + rise | once-only |
| `Magnetic` | pointer-follow wrapper, ≤8px within 120px radius | coarse pointers + reduced motion: no-op |
| `ScrollCue` | mono `SCROLL` label above 1×28px hairline tick; fades out past `scrollY > 120` | used on `/` and `/work` |
| `OccludedType` | display text layer + foreground layer (solid `--color-ink` slab or children) overlapping the type's lower-right quadrant; scroll parallax at two rates | overlap survives reduced motion |
| `Button` (`pill` variant) | `"h-11 rounded-full border border-rule bg-transparent px-5 font-mono text-meta uppercase tracking-mono text-ink hover:border-accent hover:text-accent"` — 44px height is the target size; label + focus outline (not the hairline alone) carry the affordance | |
| `Sheet` (shadcn) | mobile nav drawer; mind-node detail | Radix focus trap/restore |
| `Badge` (shadcn) | project stack/outline badges on /work panels | outline style, mono |
| Icons | `lucide-react` only, stroke width 1.25, sizes 16/20/24 | emoji never rendered as UI |

---

## 5. Window designs

Window numbers: INDEX `01`, PRACTICE `02`, CURIOSITY `03`, TOPOLOGY `04`, REACH `05`. `[DECISION]` VOID uses `00 — VOID` so the Eyebrow/frame convention holds on every route.

### 5.1 INDEX — `/`

Composition (`md`+):
- `Eyebrow` `WINDOW 01 — INDEX`.
- The author's name is the `<h1>`, display type, **broken only at owner-approved points**.
- Name spans columns 1–9 inside `OccludedType`; the ink `NOW` slab occupies columns 10–12 and overlaps only the **lower-right of the final name line** (slab content `[DECISION]`: mono uppercase `NOW`, `--tracking-mono`, paper text, bottom-aligned).
- Lede: `profile.role` wholly italic (no noun parsing) + `profile.oneLiner` roman — one sentence mixing styles, after the measured roman/italic device.
- `ScrollCue` closes the first viewport.
- Five window links below: desktop **1:5:6** index/name/description split across the 12 columns, **accent-fill hover** `[DECISION]`: `dur.xs`/`ease.out` background fill to accent, text to paper; 44px minimum target height.

Mobile (below `md`) — a different composition, not a squeezed desktop:
- Name wraps naturally (one or two lines); NOW slab **stacks below** — no parallax, no text overlap.
- Window rows become two rows each (`index + name`, then description), 44px minimum link targets.

Content source: `profile.name`, `profile.role`, `profile.oneLiner`, `profile.now` (NOW slab items), plus the five window descriptors (UI copy).

### 5.2 PRACTICE — `/work`

- `Eyebrow` `WINDOW 02 — PRACTICE`; visible `<h1>Practice</h1>`.
- **Horizontal rail:** `ResizeObserver` measures `track.scrollWidth` and viewport width after fonts/content settle. `scrollDistance = Math.max(track.scrollWidth - window.innerWidth, 0)`; section height = `window.innerHeight + scrollDistance`; sticky-section progress maps to `x: 0 → -scrollDistance`; recompute on track/viewport resize.
- Panel anatomy: period (mono meta), org, display title, summary (sans body), **numbered** impact items, outline `Badge`s for stack, `VIEW PROJECT` pill only when `href` exists.
- A bottom rule scales with scroll progress.
- Panel width `[DECISION]`: `clamp(24rem, 52vw, 44rem)` with `--space-block` gaps — sized so the track overflows at 1440×900 (the rail must exist to be verified) but reads as one panel per viewport at minimum.
- **Fallbacks:** below `md`, under reduced motion, or when `scrollDistance === 0` → the same panels render as a normal vertical stack with no excess section height. In rail mode, `focusin` maps the focused panel's `offsetLeft` to the equivalent vertical offset before scrolling — keyboard focus never leaves the viewport.
- Empty `projects` → heading plus `NO ENTRIES` (mono, ash).

### 5.3 CURIOSITY — `/play`

- `Eyebrow` `WINDOW 03 — CURIOSITY`; visible `<h1>Curiosity</h1>`.
- Dense asymmetric grid: `grid-auto-flow: dense`, 12 columns, `grid-auto-rows: clamp(4rem, 8vw, 7rem)`. `weight` controls **span only** — 1 → 3×3, 2 → 4×4, 3 → 6×5 (columns×rows); source order stays reading/tab order.
- Card anatomy: kind (mono meta), title, blurb clamped to three lines.
- Cards with `href`: anchors, 44px minimum target, focus outline, scroll parallax, fine-pointer tilt `[DECISION]`: ≤3°, `spring.soft`, no bounce.
- Cards without `href`: static tiles — no tilt, no parallax.
- Images: required dimensions, alt, lazy decoding, LQIP. Image-free cards use a **clipped typographic glyph** (the pursuit title's initial, display face) — never placeholder art.
- Below `md`: one column, automatic row height.

### 5.4 TOPOLOGY — `/mind`

- `Eyebrow` `WINDOW 04 — TOPOLOGY`; visible `<h1>Topology</h1>`.
- `MindGraph`: one **visible, accessible control per node**. A relative square canvas (`width: min(100%, 64rem); aspect-ratio: 1`) holds an `aria-hidden="true"` SVG for edges and absolutely positioned HTML node buttons at `left: x*100%`, `top: y*100%` (CMS normalized coordinates — layout is deterministic, no runtime simulation).
- Node buttons `[DECISION]`: pill-shaped, mono uppercase title, `--color-rule` border, ash text; ≥44×44px hit area; visible label; `aria-label={node.title}`; accent focus ring. No hidden duplicate controls anywhere.
- Mount: edges draw, then nodes scale in. Hover/focus accents the active node and its neighbors while others dim to `0.22`.
- Keyboard: ArrowRight/ArrowDown next, ArrowLeft/ArrowUp previous, wrapping; Tab works normally.
- Click/Enter opens the shadcn `Sheet` with title, kind, body, and connected-node buttons; selecting one **swaps content without routing**; Radix traps focus and restores it to the invoking node on close.
- Below `md`: same nodes as a visible **ordered list** (DOM order = CMS order); SVG hidden.
- Fewer than two valid nodes → ordered list only. Missing edges are warned by `content:pull`, never rendered.

### 5.5 REACH — `/contact`

- Visible `<h1>Contact</h1>`; `Eyebrow` `WINDOW 05 — REACH`.
- The email: mono link, `overflow-wrap: anywhere`, **stable `aria-label` = `profile.email`**, `aria-hidden="true"` scramble layer resolving left-to-right over 900ms. Reduced motion: final address on first paint. The real address is always in the accessibility tree immediately.
- Copy: 44px pill button; on copy, `COPIED` confirmation for 1.6s in an `aria-live="polite"` region; Clipboard API unavailable → select the email + `SELECT + COPY` fallback.
- Contact links: left-aligned mono column with Lucide icons (16/20px, stroke 1.25).
- No form, no obfuscation — the full public email displays (plan assumption).

### 5.6 VOID — `*`

Missing path renders `VOID` with the same chrome (Eyebrow `WINDOW 00 — VOID` `[DECISION]`, WindowFrame) and no fabricated content. It is the plan's sixth route, not an afterthought.

---

## 6. Content → UI mapping

| Content export | Consumed by |
|---|---|
| `profile.name` | Nav (name + monogram), Footer, INDEX `<h1>` (with owner-approved breaks) |
| `profile.role`, `profile.oneLiner` | INDEX lede (italic + roman) |
| `profile.now` | INDEX NOW slab (2–5 items) |
| `profile.location`, `profile.email` | REACH (email is the **only** email source; `ContactLink` excludes email by design) |
| `projects` | PRACTICE rail panels (period, org, title, summary, numbered impact, stack badges, optional href) |
| `pursuits` | CURIOSITY grid cards (kind, title, blurb, weight spans, optional href/image) |
| `nodes` | TOPOLOGY graph (title, kind, body, connections, x/y) |
| `links` | REACH link column (kind → icon choice: `social`/`code`/`doc`) |

Copy contract (enforced, never relaxed): first person, concise, specific, evidence-led; no résumé clichés, no invented claims. Lengths: `role` 2–8 words; `oneLiner` 60–140 chars; `now` 2–5 items of 20–80 chars; project summaries 100–240 chars with 1–4 factual impact items; pursuit blurbs 60–160 chars; mind bodies 100–500 chars. Empty collections render their defined empty states — no lorem ipsum, no stock URLs, no placeholder copy anywhere.

---

## 7. Accessibility contract

- **Contrast:** ≥4.5:1 for text/indicators in both themes; verify with axe, not nominal values.
- **Focus:** `:focus-visible` = `outline: 2px solid var(--color-accent); outline-offset: 3px`; controls on ink surfaces use the dark-theme accent token. Never communicate active/hover/focus by color alone.
- **Structure:** one `<h1>` per route; SkipLink first; `main id="main"`; `aria-current="page"` in nav; transition panel `aria-hidden`; `aria-live="polite"` for copy feedback; scramble layer `aria-hidden` with a stable accessible label.
- **Targets:** every interactive control ≥44×44px (pill buttons h-11, MENU, node buttons, window links, card anchors).
- **Keyboard:** full graph navigation (arrows wrap, Tab normal, Sheet focus trap + restore), focusin rail mapping on /work, Sheet Escape/outside-click close with focus restore.
- **Reduced motion:** `[data-motion="reduced"]` observable; behavior never removed, only animation.
- **Quality gates (Phase 5):** axe 0 serious/critical on all five routes; Lighthouse (desktop preset) performance/accessibility/best-practices ≥0.95 on `/`, `/work`, `/mind`.

---

## 8. Build walkthrough (phase-aligned)

Work only within the active phase; each gate must stay green as later phases integrate.

### Phase 1 — Foundation (design system + content boundary)

Order matters — each step unblocks the next:

1. **Scaffold** per PHASING Step 1 (deps, fonts verified via `npm view`, vite/tsconfig config, shadcn init `new-york`/`neutral`/CSS vars, `button`/`sheet`/`badge` only, CSS rename, `typecheck`/`lint` scripts). **Record the checkpoint:** `npm run build` exits 0 and `npm run dev` serves the untouched starter through `src/styles/app.css`.
2. **Content boundary:** `src/content/types.ts` (exact interfaces), one seed JSON per type (collections may be empty; `Profile` must be real and owner-approved), `src/content/index.ts` exports. Chrome reads `profile.name` from here.
3. **Tokens:** the single `@theme` block verbatim; `.dark` overrides; shadcn variable values overwritten; `theme-init.js`; focus-visible; flat-fill rule.
4. **Motion truth:** `src/lib/motion.ts` (tokens + named timing exports per 3.1).
5. **MotionProvider** + the `[data-motion="reduced"]` CSS contract.
6. **Primitives in dependency order:** `Shell` → `Eyebrow` → `WindowFrame` → `RevealText` → `Reveal` → `Magnetic` → `ScrollCue` → `OccludedType` → `GrainOverlay` → `Footer` → pill `Button` variant.
7. **Scratch render** at the app root (not a router route): type scale ramp, both themes, every primitive — then remove it before Phase 2.
8. `public/staticwebapp.config.json` (fallback, headers/CSP, cache routes) — verified at Phase 5.

Gate: typecheck/lint/build green; `dist/` includes `index.html` + `staticwebapp.config.json`; scratch render demonstrates ramp/themes/primitives; chrome shows real profile; no `gradient(` in authored source.

### Phase 2 — Shell

1. `routes.tsx` + lazy page modules (placeholder headings only — no Eyebrow/WindowFrame yet on pages; they arrive in Phase 4 with real content).
2. `RootLayout` with wipe machinery (Section 3.2), scroll restoration, `SkipLink`/`Nav`/`main`/`Footer`/`GrainOverlay`.
3. `Nav` desktop + mobile (`Sheet` menu, numbered links, condense-on-scroll monogram + 92% paper fill).
4. Placeholder headings per window (`INDEX`, `Practice`, `Curiosity`, `Topology`, `Contact`, `VOID`).

Gate: five routes + wildcard render; desktop/mobile nav works; wipe plays; reduced-motion crossfade; `aria-current` correct; focus never trapped.

### Phase 3 — Content & CMS

No UI design work — but it completes the content the UI renders: owner-approved seeds (collections), `content-pull.mjs`, `.env.example`, `studio/` package (schemas mirroring interfaces; verify locally), webhook authored but not activated. Gate per PHASING (offline build, pull refresh, Studio loads locally).

### Phase 4 — The five windows

Three independent tracks; implement in any order, then run the combined gate:

- **Track A:** INDEX composition (name columns 1–9 + OccludedType + NOW slab columns 10–12, italic/roman lede, ScrollCue, 1:5:6 rows with accent-fill hover, mobile stack) and REACH (scramble email, copy + COPIED, fallback, links column).
- **Track B:** PRACTICE rail (ResizeObserver mechanics, panel anatomy, progress rule, all three fallbacks, NO ENTRIES) and CURIOSITY dense grid (spans, tilt/parallax only on `href` cards, LQIP images, glyph tiles, mobile single column).
- **Track C:** TOPOLOGY graph (SVG edges + HTML node buttons, arrow navigation, emphasis/dim, detail Sheet with swap + focus restore, mobile ordered list).

Gate: behavioral gates 1–6 against `dist` with **evidence retained** — screenshots + accessibility trees for all six routes, wipe observation, reduced-motion reload, /work viewport assertions (1440×900 negative X; 390×844 stack), /mind keyboard + Sheet + mobile list, /contact scramble samples (~200ms vs ~1200ms).

### Phase 5 — Ship

Policy gates (`check-bans`, `check-budget`, `check-secrets`), `lighthouserc.cjs`, workflow, external activation (Studio deploy, CORS, webhook token, secrets), then full proof: static gates, behavioral 1–7 rerun with evidence, axe, LHCI, type & rhythm conformance (Section 9), live deployment verification. Design work here is limited to **measured `@theme` corrections only** (Section 9 procedure) — never layout, colors, or imagery.

---

## 9. Design verification checklist

Type & rhythm conformance (Phase 5, `/` at 1440×900, measured against these fixed thresholds):

- Display/body ratio in **5:1–10:1** (measure rendered display size vs rendered body size).
- Eyebrow size in **[display/18, display/6]**.
- Eyebrow→display gap within **10% of `0.35×`** the rendered display size.
- Section interval ≥ **2.5×** the largest intra-block gap.
- Corrections adjust **only `@theme` values**.

Behavioral evidence checklist (Phase 4 gate + Phase 5 rerun): six route screenshots + accessibility trees; wipe label + `data-motion` + scroll position; reduced-motion reload assertions (RevealText transform `none`, static ScrollCue, no parallax/tilt/draw, crossfade); /work 1440/390 assertions; /mind keyboard sequence + Sheet title + focus restore + mobile list; /contact scramble samples + reduced-motion first-paint value.

Ban checklist (runs from Phase 1 mentally, enforced at Phase 5): `Inter` in built CSS; any `gradient(`; Extended Pictographic in `src/components/**`/`src/pages/**` (content JSON excluded); `mx-auto text-center` in page-level classes; placeholder/stock hosts anywhere in `src/`; emoji as UI anywhere; inline timing literals; more than one `<h1>` per route; identity/copy hardcoded outside `src/content`.

---

## 10. Do-not list (enforced)

1. No gradients — flat fills only, ever.
2. No emoji as icons; no emoji in UI chrome.
3. `Inter` is never the display face (or any face — it is banned from built CSS outright).
4. No stock/AI placeholder imagery; no lorem ipsum; no invented biography or claims.
5. No centered-everything layouts; no floating pill nav; no `mx-auto text-center` page compositions.
6. No inline motion timings — everything from `src/lib/motion.ts` (including named route/cue/scramble/feedback exports).
7. No `layoutId` (domAnimation excludes layout features); no `motion.*` components under `LazyMotion strict` — use `m.*`.
8. No bounce/overshoot easing; `spring.soft` only for pointer-tracked motion.
9. No second `<h1>`, no promoted eyebrow, no color-only state communication.
10. No runtime content requests; no second source of truth for email or identity.
11. No OS-theme following — light first, explicit toggle, persisted.
12. No editing files to make gates pass; no shipping with a red gate.

---

## Appendix — Build-order quick reference

| Phase | Builds | Design authority |
|---|---|---|
| 1 | tokens, motion, provider, primitives, chrome, content boundary, config | §2, §3, §4 |
| 2 | routes, layout, wipe, nav | §3.2, §4 (Nav) |
| 3 | seeds, pull, studio | §6 |
| 4 | INDEX, REACH, PRACTICE, CURIOSITY, TOPOLOGY, VOID | §5 |
| 5 | gates, CI, deployment, conformance | §9, §10 |
