# Personal Site — "Five Windows"

## Context

Build a personal site for one author: who they are, what they enjoy, how they think, and what they do professionally. The signed-off concept is five named windows—`INDEX`, `PRACTICE`, `CURIOSITY`, `TOPOLOGY`, `REACH`—with distinct layout logic but one type/grid/palette/motion system. **The visitor goal is understanding, not conversion:** exploration is the primary action, so no persistent “hire me” funnel or repeated contact CTA is added. Motion is **expressive but disciplined**: route transition plus one signature structural interaction per page; decorative motion that does not explain hierarchy is removed.

End state: the repository root contains a fast, accessible Vite + React 19 + TypeScript + Tailwind + shadcn/ui site deployed to Azure Static Web Apps, using owner-supplied content edited in a separately hosted Sanity Studio and baked into the build. The calibrated typography scale, spacing rhythm, and motion craft below govern those three dimensions only—not layout or palette.

Hard ban list, enforced by an automated check (Step 9): no purple gradients (no gradients at all in the palette), no emoji used as icons, Inter never used as the display face, no generic stock-photo placeholders, no centered-everything layouts (every page's primary axis is off-center).

## Type & rhythm calibration (Step 0 — DONE; findings below are the calibrated values)

The type scale, spacing rhythm, and motion devices below were measured from private design references that are not part of this repository. The numbers are the standard in their own right; treat the thresholds, not any source image, as the thing to conform to.

**Read this before applying them: the sources all violate the ban list.** They were purple gradients over AI/stock hero renders, centered stacks, and floating pill navs. They are a *craft* benchmark, not a visual one. Take the numbers below and nothing else — do not reintroduce a purple hero, a stock/AI background, a pill nav, or a centered hero in the name of "matching a reference".

**Type scale (measured, normalized to a 1440px viewport).** Where the measured sources disagreed, the personal-portfolio reading — the closest analogue to this site — governs.
- Measured display sizes ranged ≈85–165px. At viewports **≥768px**, display-to-body ratio sits between **5:1 and 10:1**; the tokens land at ≈8.5:1 at 1440px. Mobile deliberately falls below that band so names do not consume the entire screen.
- A **mono eyebrow at ≈ 9–11px with ~0.28em tracking** sits immediately above the display line. That contrast jump is the most transferable device measured and is promoted to a system role: `--text-eyebrow` + `--tracking-eyebrow`, rendered on every window.
- **Roman and italic mix within a single serif sentence.** Adopted for the lede on `/`.
- The governing display reading is a high-contrast serif at near-neutral tracking, not a light geometric sans at wide tracking. The serif reading wins, so `--tracking-display` moves from `-0.035em` to **`-0.015em`** — a Didone-class serif at 11rem needs only a slight negative, and -0.035em would collide the thin strokes.
- Actions are small ghost pills: hairline border, ~34px tall, generous horizontal padding, mono label. That is the `button` variant the site uses; no filled buttons except the accent hover on the `/` window rows.

**Spacing rhythm (measured).** Hero intervals, expressed as a multiple of the rendered display size: eyebrow→display ≈ 0.35×, display→lede ≈ 0.5×, lede→body ≈ 0.4×, body→actions ≈ 0.6×. Section-to-section is roughly **3× the largest intra-block interval**. Split sections divide heading-left / body-right at ≈ 1:1.4. Conclusion — **tight inside a block, very large between blocks**; the existing `--space-block` : `--space-section` ratio of ~1:3 is confirmed correct. A narrow left rail and the fluid `--gutter` share the same narrow-edge rhythm; do not claim pixel equivalence.

**Motion character.** [INFERENCE — still measurements cannot show motion; read from composition and genre.]
- Stage the display wordmark *behind* the foreground subject so the hero reads as layered depth rather than flat text. Adopted as the occlusion device on `/`, achieved with a solid slab and the NOW column instead of photography.
- A nav that floats clear of the page implies a nav that reacts to scroll. Adopted as condense-on-scroll behavior on the site's own full-bleed hairline bar; the pill itself is not copied.
- A small letterspaced `SCROLL` label above a hairline tick closes the hero. Adopted as a `ScrollCue` component.
- Nothing measured suggests bounce. Easing stays `ease.out` (settle, no overshoot); `spring.soft` is reserved for pointer-tracked motion only.


## Approach

### Step 1 — Scaffold (blocks everything)

Run in the repository root (repo root is the app root; no `apps/` nesting).

```
npm create vite@latest . -- --template react-ts
npm i react-router motion @sanity/client @sanity/image-url clsx tailwind-merge class-variance-authority lucide-react
npm i -D tailwindcss @tailwindcss/vite @types/node @axe-core/cli @lhci/cli
npm i @fontsource/instrument-serif @fontsource-variable/space-grotesk @fontsource-variable/jetbrains-mono
```

Verify each `@fontsource*` package name resolves before relying on it (`npm view <pkg> version`). If `@fontsource-variable/space-grotesk` does not exist, use `@fontsource/space-grotesk` with weights 400/500/700 and keep the CSS variable name unchanged.

- `vite.config.ts`: plugins `react()` + `tailwindcss()`; `resolve.alias` `@` → `./src`; `build.target: 'es2022'`; `build.sourcemap: false`.
- `tsconfig.app.json`: add `"baseUrl": "."`, `"paths": { "@/*": ["./src/*"] }`, and `"resolveJsonModule": true` under `compilerOptions`; the last setting is required because `src/content/index.ts` imports JSON. `tsconfig.json` remains the Vite solution-style project-reference file.
- shadcn init: `npx shadcn@latest init` → style `new-york`, base color `neutral`, CSS variables **yes**. Add only `button`, `sheet`, and `badge`; everything else is hand-built.
- **Reconciliation rule:** shadcn writes a `:root` / `.dark` token block into `src/index.css`. Keep shadcn's *variable names* (`--background`, `--foreground`, `--primary`, `--border`, `--ring`, …) and overwrite their *values* with the palette in Step 3, so shadcn components inherit the system automatically. Do not maintain a parallel set of color variables.
- Rename `src/index.css` → `src/styles/app.css`, update the import in `src/main.tsx`.
- `package.json` scripts must include `"typecheck": "tsc -b"` and `"lint": "eslint . --max-warnings=0"` in addition to Vite's `dev`, `build`, and `preview`; later gates reference these exact names.

**Icons:** `lucide-react` only, stroke width 1.25, size 16/20/24. Emoji are never rendered as UI.

Done when `npm run build` exits 0 and `npm run dev` serves the untouched Vite starter through the new CSS entry.

### Step 2 — Routing shell + page-transition machinery

Depends on Step 1. Independent of Steps 3–4 after the file skeleton exists.

`src/main.tsx` mounts `<RouterProvider router={router} />`. `src/routes.tsx` defines one chrome route and one wildcard:

| path | route module | window name |
|---|---|---|
| `/` (index child) | `src/pages/Index.tsx` | `INDEX` |
| `/work` | `src/pages/Work.tsx` | `PRACTICE` |
| `/play` | `src/pages/Play.tsx` | `CURIOSITY` |
| `/mind` | `src/pages/Mind.tsx` | `TOPOLOGY` |
| `/contact` | `src/pages/Contact.tsx` | `REACH` |
| `*` | `src/pages/NotFound.tsx` | `VOID` |

The route object is `{ path: '/', Component: RootLayout, children: [...] }`. Every page module named above exports `export function Component(): JSX.Element`; the route uses `lazy: () => import('@/pages/<Name>')`, matching React Router's documented lazy-module contract. Each window is therefore its own chunk with no custom lazy wrapper.

`src/layouts/RootLayout.tsx` imports `{ AnimatePresence, m }` from `motion/react`:
- Renders `<SkipLink/>`, `<Nav/>`, `<main id="main">`, `<Footer/>`, `<GrainOverlay/>`.
- Page transition: `const location = useLocation()` → `<AnimatePresence mode="wait" initial={false}><m.div key={location.pathname} …><Outlet/></m.div></AnimatePresence>`.
- Transition spec: exit — a solid `--paper` panel wipes up from the bottom (`clipPath` inset bottom 100%→0) over `0.42s` with `ease.inOut`, the window name from the table above centered in it in mono uppercase, tracking `0.24em`; enter — the panel continues up and off (inset top 0→100%) over `0.42s` while page content runs its own reveal. Under reduced motion this collapses to a `0.15s` opacity crossfade with no panel.
- Scroll restoration: on every pathname change, call `window.scrollTo({ top: 0, behavior: 'auto' })` before the entering page reveals.

`<Nav/>` is left-aligned and top-pinned. At `md` and above: full name hard-left, five mono window links hard-right, full-bleed hairline underneath. `aria-current="page"` identifies the active route; its `::after` underline animates `scaleX(0→1)` with `dur.sm` and `ease.out`. Do not use `layoutId`: `LazyMotion(domAnimation)` intentionally excludes layout-animation features. Past 96px of scroll, the name condenses to its monogram and the bar gains a 92%-opaque `--color-paper` fill.

Below `md`: show the monogram permanently plus a mono `MENU` button with a 44×44px target. It opens the existing shadcn `Sheet` from the right with the five window links as a left-aligned numbered list. Selecting a link closes the Sheet before navigation; Escape and outside-click close it; Radix restores focus to `MENU`. The global reduced-motion rule removes transition animation but not behavior.

The wipe panel and its transient route label are `aria-hidden="true"` so screen readers announce only the new page heading.

Done when the five window routes and wildcard route render placeholder headings, desktop and mobile navigation work, and navigation between window routes plays the wipe.

### Step 3 — Design system (blocks 5, 6, 7)

Depends on Step 0 + Step 1.

**`src/styles/app.css`** — Tailwind v4 CSS-first config. One `@theme` block:

```css
@import "tailwindcss";
@import "@fontsource/instrument-serif/400.css";
@import "@fontsource/instrument-serif/400-italic.css";
@import "@fontsource-variable/space-grotesk";
@import "@fontsource-variable/jetbrains-mono";

@theme {
  --font-display: "Instrument Serif", "Iowan Old Style", Georgia, serif;
  --font-sans: "Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif;
  --font-mono: "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace;

  --color-ink:    oklch(0.17 0.010 60);
  --color-paper:  oklch(0.960 0.012 85);
  --color-ash:    oklch(0.44 0.012 70);
  --color-accent: oklch(0.46 0.190 35);
  --color-rule:   oklch(0.82 0.010 80);

  --text-eyebrow: clamp(0.625rem, 0.60rem + 0.12vw, 0.72rem);
  --text-meta:    clamp(0.6875rem, 0.66rem + 0.14vw, 0.78rem);
  --text-body:    clamp(1rem, 0.95rem + 0.25vw, 1.15rem);
  --text-lede:    clamp(1.25rem, 1.05rem + 0.9vw, 1.75rem);
  --text-h3:      clamp(1.6rem, 1.2rem + 1.7vw, 2.6rem);
  --text-h2:      clamp(2.2rem, 1.3rem + 3.6vw, 4.4rem);
  --text-display: clamp(3.2rem, 0.6rem + 10.5vw, 11rem);

  --leading-display:  0.90;
  --leading-h2:       1.02;
  --tracking-display: -0.015em;
  --tracking-mono:    0.22em;
  --tracking-eyebrow: 0.28em;

  --space-section: clamp(6rem, 3rem + 11vw, 14rem);
  --space-block:   clamp(2rem, 1.2rem + 3.2vw, 4.5rem);
  --gutter:        clamp(1.25rem, 0.6rem + 2.6vw, 4rem);
  --measure:       62ch;
}
```

**Theme default is art-directed, not OS-derived.** First visit renders light. `.dark` swaps ink/paper, sets `--color-ash: oklch(0.72 0.012 70)`, `--color-accent: oklch(0.76 0.150 45)`, and `--color-rule: oklch(0.36 0.010 80)`. These text/indicator colors must maintain ≥4.5:1 against their theme background; verify both in axe rather than trusting nominal OKLCH values. A footer toggle persists `window-theme`. `public/theme-init.js` is a blocking external head script that applies a stored `.dark` class before CSS; no inline-script CSP exception. OS color preference is not consulted; reduced-motion preference always is.

**Global typography and focus:** `body` uses `--font-sans` at `--text-body`; display names/titles use Instrument Serif; UI/meta/eyebrows use mono. Every route has exactly one `<h1>`: the display name on `/`, otherwise the visible page title; never promote the eyebrow. `:focus-visible` uses `outline: 2px solid var(--color-accent); outline-offset: 3px`; controls on ink surfaces use the dark-theme accent token. Never communicate active/hover/focus state by color alone.

**Palette rules:** flat fills only. No authored `linear-gradient` / `radial-gradient`. Depth comes from rules, accent, overlap, and grain.

**`src/components/GrainOverlay.tsx`** — fixed, `pointer-events-none`, `z-50`, an inline SVG `feTurbulence baseFrequency="0.82" numOctaves="3"` rendered once into a data URI, `opacity: 0.035`, `mix-blend-mode: multiply` (light) / `screen` (dark). This is the texture layer that replaces stock imagery.

**`src/lib/motion.ts`** — the single source of motion truth. Every animation imports from here; no inline magic numbers in pages.

```ts
export const ease = { out: [0.16, 1, 0.3, 1], inOut: [0.65, 0, 0.35, 1] } as const;
export const dur  = { xs: 0.18, sm: 0.32, md: 0.56, lg: 0.9 } as const;
export const spring = { soft: { type: 'spring', stiffness: 220, damping: 30, mass: 0.9 } } as const;
export const stagger = 0.06;
```

**`src/components/MotionProvider.tsx`** — wraps the app in `<LazyMotion features={domAnimation} strict>` (keeps the motion bundle small; pages must therefore use `m.*`, not `motion.*`). Reads `useReducedMotion()` and sets `document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'`, and exposes the boolean via context hook `useMotionMode()`. **`[data-motion="reduced"]` is the observable contract asserted in Verification.** A companion CSS rule zeroes all transition/animation durations under that attribute.

**Primitives** (all in `src/components/`):
- `RevealText.tsx` — takes `as`, `text`, `delay`. Splits on `\n` into lines; each mask is `overflow-hidden` with `0.08em` block padding and matching negative block margin so Instrument Serif ascenders/descenders are not clipped at `--leading-display: 0.90`. Its `m.span` animates `y: '110%' → 0` with `dur.md` / `ease.out`, staggered by `stagger`. Reduced motion renders the final text immediately.
- `WindowFrame.tsx` — the recurring motif. A `1px` `--color-rule` inset border whose four edges draw in (`scaleX`/`scaleY` `0→1` from the corner, `dur.lg`, `ease.out`, 40 ms apart), plus a two-digit window index at top-right — the same `nn` the page's `Eyebrow` shows, so the frame annotation and the content label never disagree. The window *name* is rendered only by `Eyebrow`; the frame itself never prints it. Every page is wrapped in it.
- `Magnetic.tsx` — pointer-follow wrapper: translates its child up to `8px` toward the cursor within a `120px` radius using `useMotionValue` + `useSpring(spring.soft)`. No-ops on coarse pointers (`matchMedia('(pointer: coarse)')`) and under reduced motion.
- `Reveal.tsx` — `whileInView` fade+`y:24px→0`, `once: true`, `margin: '-12% 0px'`.
- `Eyebrow.tsx` — mono, uppercase, `--text-eyebrow`, `--tracking-eyebrow`, `--color-ash`. Renders `WINDOW <nn> — <NAME>` on every page directly above that page's display line, at `0.35×` the display size of clearance. This is the device that carries the type-contrast bar.
- Extend `buttonVariants` in `src/components/ui/button.tsx` with `pill: "h-11 rounded-full border border-rule bg-transparent px-5 font-mono text-meta uppercase tracking-mono text-ink hover:border-accent hover:text-accent"`. The 44px height supplies the target size; label and focus outline—not the decorative hairline alone—carry the affordance. Every CTA uses `<Button variant="pill">`; links use `asChild`; the filled default variant is never rendered.
- `ScrollCue.tsx` — mono `SCROLL` label above a `1px × 28px` hairline tick whose `scaleY` loops `0→1` from the top every 1.8 s with `ease.inOut`. Fades out once `scrollY > 120`. Static (no loop) under reduced motion. Used on `/` and `/work`.
- `OccludedType.tsx` — the depth device without photography. Renders its display text in one layer, then a foreground layer (a solid `--color-ink` slab, or arbitrary children) that overlaps the type's lower-right quadrant; on scroll the two layers translate at different rates (`useScroll` → background `y: 0 → -40px`, foreground `y: 0 → -96px`). Under reduced motion both layers are static but the overlap remains, so the composition still reads as layered.

**Layout rule (anti-centering):** `src/components/Shell.tsx` provides the asymmetric grid — 12 columns, `--gutter` padding, `max-width: 1440px`, and content placed in `col-start-1 col-span-8` or `col-start-4 col-span-9` variants. Nothing uses `mx-auto text-center` as a page-level layout. Only the transition panel's label is centered.
`Footer.tsx` is a sparse, left-aligned mono colophon: `© <current year> <profile.name>` on the left and the theme toggle on the right. It does not repeat navigation or add social links already present on `/contact`.

Done when a scratch route renders the type scale ramp, both themes, and each primitive.

### Step 4 — Content layer + CMS (independent of Steps 2–3; blocks 5, 6, 7)

**Design decision — content is baked at build time, not fetched at runtime.** Committed seed JSON is the fallback source of truth, so the app builds and runs with zero CMS credentials; `npm run content:pull` overwrites the seeds from Sanity in CI before `vite build`.

- `src/content/types.ts` — hand-written TypeScript interfaces (below). No codegen.
- `src/content/*.json` — **committed** seed files, one per type, containing the author's real content (write real copy, never lorem ipsum, never stock-photo URLs).
- `src/content/index.ts` — imports the JSON, casts to the interfaces, exports `profile`, `projects`, `pursuits`, `nodes`, `links`. Pages import only from here and never from a network call.

Interfaces (exact):

```ts
export interface Profile { name: string; role: string; oneLiner: string; now: string[]; location: string; email: string; }
export interface Project { slug: string; title: string; org: string; role: string; period: string; summary: string; impact: string[]; stack: string[]; href?: string; }
export interface Pursuit { slug: string; title: string; kind: 'make' | 'move' | 'read' | 'listen' | 'collect'; blurb: string; weight: 1 | 2 | 3; href?: string; image?: ImageRef; }
export interface MindNode { slug: string; title: string; kind: 'idea' | 'tool' | 'habit' | 'question'; body: string; connections: string[]; x: number; y: number; }
export interface ContactLink { label: string; href: string; kind: 'social' | 'code' | 'doc'; }
export interface ImageRef { url: string; alt: string; width: number; height: number; lqip?: string; }
```
**Copy contract:** first person, concise, specific, and evidence-led; no résumé clichés or invented claims. `role` is 2–8 words; `oneLiner` 60–140 characters; `now` contains 2–5 items of 20–80 characters; project summaries 100–240 characters with 1–4 factual impact items; pursuit blurbs 60–160 characters; mind bodies 100–500 characters. `profile.email` is the only email source—`ContactLink` deliberately excludes email to prevent duplicate truth.

`MindNode.x` / `.y` are normalized `0–1` coordinates authored in the CMS, so the graph layout is deterministic and identical between build and runtime. No force simulation at runtime.

**Sanity content source; Studio is deployed separately.** Sanity's official embedding documentation recommends its hosted deployment, and Azure Static Web Apps does not apply route rules to requests resolved by `navigationFallback`; an embedded Studio therefore cannot safely receive a separate CSP on this SPA. Keep Studio outside the site bundle.
- Root `.env.example` contains `SANITY_PROJECT_ID=` and `SANITY_DATASET=production`. These public identifiers are consumed only by `scripts/content-pull.mjs`; no `VITE_` variables or read token exist in the site bundle.
- `scripts/content-pull.mjs` creates `@sanity/client` with `projectId: process.env.SANITY_PROJECT_ID`, `dataset: process.env.SANITY_DATASET ?? 'production'`, `apiVersion: '2026-08-02'`, `useCdn: false`; runs one GROQ query per type; resolves images with `@sanity/image-url` to `?auto=format&fit=max&w=1600` plus `metadata.lqip`; validates that the singleton profile exists and `profile.email` is non-empty; warns once for each missing mind-node connection; and writes stable-key-order `src/content/*.json`. Exact script: `"content:pull": "node scripts/content-pull.mjs"`.
- `studio/package.json` is an independent package with `sanity` and `@sanity/vision`; scripts are `"dev": "sanity dev"` and `"deploy": "sanity deploy"`. `studio/sanity.config.ts` uses `process.env.SANITY_STUDIO_PROJECT_ID`, `process.env.SANITY_STUDIO_DATASET ?? 'production'`, and schemas mirroring the interfaces exactly. `studio/.env.example` contains those two variables. Run Studio locally from the `studio/` directory; deploy it to Sanity's hosted `*.sanity.studio` domain and add that domain to Sanity CORS with authenticated requests enabled.
- A Sanity publish webhook sends `POST https://api.github.com/repos/<owner>/<repo>/dispatches` with body `{"event_type":"cms-publish"}` and `Authorization: Bearer <fine-grained GitHub token>` stored only in Sanity webhook configuration. Restrict the token to this repository with `Contents: write`, the permission GitHub requires for repository dispatch.

Done when `npm run build` succeeds with no `.env` present from committed content, and—with the two root Sanity variables set—`npm run content:pull` refreshes all five JSON files without emitting missing-profile/email errors.

### Step 5 — `/` (Index) and `/contact` (Reach)

Depends on Steps 2–4. Independent of Steps 6 and 7 — different files, no shared edits.

**`/` — the masthead window.** `Eyebrow` reads `WINDOW 01 — INDEX`; the author's name is the route's `<h1>`, set in display type and broken only at owner-approved points. At `md+`, it spans columns 1–9 inside `OccludedType`; the ink `NOW` slab occupies columns 10–12 and overlaps only the lower-right of the final name line. The lede renders `profile.role` wholly in italic—no noun parsing—and `profile.oneLiner` in roman. `ScrollCue` closes the first viewport. Below, five window links use the desktop 1:5:6 index/name/description split and accent-fill hover.
- Below `md`, the name uses its natural one- or two-line wrap; the NOW slab stacks below with no parallax or text overlap; window rows become two rows (`index + name`, then description) with a 44px minimum link target. This is an intentionally different mobile composition, not a squeezed desktop layout.

**`/contact` — the spare window.** The visible page title is `<h1>Contact</h1>`. The email is a mono link below it with `overflow-wrap: anywhere`, a stable `aria-label` equal to `profile.email`, and a scramble layer marked `aria-hidden="true"` that resolves left-to-right over 900ms; reduced motion shows the final address immediately. Copy uses a 44px pill button, confirms `COPIED` for 1.6s in an `aria-live="polite"` region, and falls back to selecting the email plus `SELECT + COPY` when Clipboard API is unavailable. Contact links form a left-aligned mono column with Lucide icons.

### Step 6 — `/work` (Practice) and `/play` (Curiosity)

Depends on Steps 2–4. Independent of Steps 5 and 7.

**`/work` — linear/structured thinking.** Start with `Eyebrow WINDOW 02 — PRACTICE` and visible `<h1>Practice</h1>`, then the horizontal rail. A `ResizeObserver` measures `track.scrollWidth` and viewport width after fonts/content settle. Compute `scrollDistance = Math.max(track.scrollWidth - window.innerWidth, 0)`; section height = `window.innerHeight + scrollDistance`; map sticky-section progress to `x: 0 → -scrollDistance`; recompute on track/viewport resize. Each project panel shows period, org, display title, summary, numbered impact, outline badges, and `VIEW PROJECT` only when `href` exists. A bottom rule scales with progress.
- **Fallbacks:** below `md`, when reduced motion is active, or when `scrollDistance === 0`, render the same panels as a normal vertical stack and do not create excess section height. In rail mode, `focusin` maps the focused panel's `offsetLeft` to the equivalent vertical section offset before scrolling, so keyboard focus cannot remain off-screen.
- Empty `projects` → render the heading plus `NO ENTRIES`.

**`/play` — associative thinking.** Start with `Eyebrow WINDOW 03 — CURIOSITY` and visible `<h1>Curiosity</h1>`, then a dense asymmetric grid. Use `grid-auto-flow: dense`, 12 columns, and `grid-auto-rows: clamp(4rem, 8vw, 7rem)`. `weight` controls span only (1 → 3×3, 2 → 4×4, 3 → 6×5); source order remains reading/tab order. Below `md`, use one column and automatic row height. Cards show kind, title, and a maximum three-line blurb. Cards with `href` are anchors with 44px minimum targets, focus outline, parallax, and fine-pointer tilt; cards without `href` are static tiles with no tilt. Images require dimensions, alt, lazy decoding, and LQIP; image-free cards use a clipped typographic glyph, never placeholder art.

### Step 7 — `/mind` (Topology)

Depends on Steps 2–4. Independent of Steps 5 and 6.

Start with `Eyebrow WINDOW 04 — TOPOLOGY` and visible `<h1>Topology</h1>`. The body is the signed-off interactive node graph—the literal answer to "how my brain works."

- `MindGraph.tsx` uses one visible, accessible control per node. A relative square canvas (`width: min(100%, 64rem); aspect-ratio: 1`) contains an `aria-hidden="true"` SVG for edges and absolutely positioned HTML node buttons at `left: x*100%`, `top: y*100%`. Every button has visible 44×44px minimum hit area, visible label, `aria-label={node.title}`, focus ring, and click behavior; there is no hidden duplicate control.
- Below `md`, the same buttons switch to a visible ordered list and the SVG hides. DOM order is CMS order. ArrowRight/ArrowDown focus next, ArrowLeft/ArrowUp previous, wrapping; Tab works normally.
- On mount, edges draw then node buttons scale in. Hover/focus accents the active node and neighbors while others dim to `0.22`; reduced motion renders complete and changes emphasis instantly.
- Click/Enter opens the shadcn Sheet with title, kind, body, and connected-node buttons. Selecting one swaps content without routing; Radix traps focus and restores it to the invoking node on close.
- Validation omits missing edges and reports them during `content:pull`; fewer than two valid nodes renders only the visible ordered list.

### Step 8 — Azure Static Web Apps deployment

Depends on Step 1; can be authored in parallel with Steps 5–7.

**`public/staticwebapp.config.json`** (Vite copies it to `dist/staticwebapp.config.json`, which Azure requires):
- `navigationFallback`: `{ "rewrite": "/index.html", "exclude": ["/assets/*", "*.{png,jpg,svg,webp,avif,woff2,ico,txt,xml,js,css}"] }`.
- `globalHeaders`: `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and CSP `default-src 'self'; img-src 'self' data: https://cdn.sanity.io; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.
- `routes` contains cache rules: `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`; `/index.html`, `/theme-init.js`, and `/staticwebapp.config.json` → `Cache-Control: no-cache`.

**`.github/workflows/azure-static-web-apps.yml`**:
- Triggers: push to `main`; pull requests against `main` with `opened/synchronize/reopened/closed`; `repository_dispatch: [cms-publish]`.
- `build_and_deploy` runs for pushes, repository dispatches, and non-closed PR events: checkout → Node 22/npm cache → `npm ci` → optional `content:pull` with `SANITY_PROJECT_ID`/`SANITY_DATASET` mapped from secrets → `npm run typecheck` → `npm run lint` → `npm run build` → ban/budget/secret checks → root and Studio high-severity dependency audits → `npm run audit:lighthouse` → `Azure/static-web-apps-deploy@v1` with `action: upload`, `skip_app_build: true`, `app_location: "dist"`, `output_location: ""`, `api_location: ""`, deployment token, and `repo_token`. Build-dependent checks never run before `dist` exists.
- `close_pull_request` runs only when a PR is closed and calls the same action with `action: close`; it does not install or rebuild.
- The deployment token and optional Sanity variables are repository secrets. `scripts/check-secrets.mjs` fails if the literal names `AZURE_STATIC_WEB_APPS_API_TOKEN`, `SANITY_PROJECT_ID`, `SANITY_DATASET`, `GITHUB_TOKEN`, or `Bearer ` occur in `dist/assets/*`.

**Rollback procedure:**
- Use the GitHub Actions run history to identify the last known-good deployed commit. Never reset or force-push `main`.
- Revert the faulty deployment commit(s) with `git revert --no-edit <sha>` and push the resulting revert commit to `main`. The same workflow must run every type, lint, build, policy, audit, and Lighthouse gate before it redeploys the reverted artifact; a manual upload may not bypass those gates.
- A rollback is complete only when the workflow is green, the production URL serves the revert commit over HTTPS, `/`, `/work`, `/play`, `/mind`, `/contact`, and a missing path return the expected application, and the production headers still match `public/staticwebapp.config.json`.
- If the deployment cannot run because a required Azure secret or resource is unavailable, leave production unchanged, restore the service prerequisite in its secret store, and re-run the revert commit. A local green build is not rollback evidence.

**Executable policy gates:**
- `scripts/check-bans.mjs`: fail on `Inter` in built CSS; any authored `gradient(` (the chosen art direction is flat, stricter than the purple-gradient ban); Extended Pictographic characters in `src/components/**/*.tsx` or `src/pages/**/*.tsx` (content JSON is excluded because the ban is emoji *as icons*); `mx-auto text-center` in page-level class strings; or known placeholder/stock hosts anywhere in `src/`.
- `scripts/check-budget.mjs`: fail if any site JS chunk exceeds **180 kB gzipped** or total initial CSS exceeds **28 kB gzipped**.
- `lighthouserc.cjs`: `collect.startServerCommand` is `npm run preview -- --host 127.0.0.1`, `startServerReadyPattern` is `Local:`, URLs are `/`, `/work`, `/mind`, and `numberOfRuns: 1`. Set `collect.settings.preset: "desktop"` explicitly; assertions require performance/accessibility/best-practices ≥0.95. Script `"audit:lighthouse": "lhci autorun"`.

### Step 9 — Prove it

See Verification. Nothing ships until every command there passes.

## Critical files & anchors

| Path | Anchor | Why it disambiguates |
|---|---|---|
| `src/styles/app.css` | the single `@theme` block | Only place tokens are defined; shadcn's generated variable *names* are kept and their *values* overwritten here. |
| `src/lib/motion.ts` | `ease`, `dur`, `spring`, `stagger` | Every page imports timing from here; inline durations are a defect. |
| `src/components/MotionProvider.tsx` | `data-motion` on `<html>` | The observable reduced-motion contract that Verification asserts. |
| `src/content/index.ts` | `profile`, `projects`, `pursuits`, `nodes`, `links` | The only content boundary pages may import; keeps the CMS swappable and the build offline-safe. |
| `public/staticwebapp.config.json` | fallback + CSP + cache routes | Must be copied into `dist`; there is no embedded Studio path or route-specific CSP. |

## Verification

Run from the repository root. Every command must pass before the work is considered done; none of these files may be edited to make a check pass.

**Static gates**
```
npm run typecheck          # tsc --noEmit → exit 0
npm run lint               # eslint . --max-warnings=0 → exit 0
npm run build              # dist/ includes index.html and staticwebapp.config.json
npm run check:bans         # executable ban contract → exit 0
npm run check:budget       # <180 kB gz per JS chunk; <28 kB gz initial CSS
npm run check:secrets      # no secret names/authorization literals in built assets
npm run check:audit        # root dependency audit has no high/critical findings
npm audit --prefix studio --audit-level=high
                             # Studio dependency audit has no high/critical findings
```

**Behavioral gates** — serve `dist` with `npm run preview` at `http://localhost:4173`, then drive it:
1. Visit `/`, `/work`, `/play`, `/mind`, `/contact`, and a missing path. Capture each accessibility tree and screenshot. Expected: five distinct, off-center window compositions; missing path renders `VOID`.
2. Navigate `/` → `/work`. Expected: wipe label `PRACTICE`, `data-motion="full"`, and final scroll position 0.
3. Emulate reduced motion and reload `/`. Expected: `data-motion="reduced"`, RevealText transform `none`, static ScrollCue, no parallax/tilt/draw animations, and navigation crossfades without a wipe panel.
4. At 1440×900, scroll `/work` to 50% and assert a negative X transform; then at 390×844 assert a vertical stack, no X transform, and no excess spacer height.
5. On `/mind`, Tab to the first visible node; press ArrowRight and verify focus moves to the next visible node; Enter opens the correctly titled Sheet; Escape closes it and restores focus. At 390×844, verify the same controls are a visible ordered list and the decorative SVG is hidden.
6. On `/contact`, sample the email at ~200 ms and ~1200 ms. Expected: values differ, then settle exactly to `profile.email`. Under reduced motion, the final value is present on first sample.
7. With root Sanity env variables absent, `npm run build` succeeds from committed content. With them set, `npm run content:pull` refreshes content and rejects an empty profile/email.

**Quality gates**
```
npm exec axe http://localhost:4173/ http://localhost:4173/work http://localhost:4173/play http://localhost:4173/mind http://localhost:4173/contact
    # 0 serious or critical violations
npm run audit:lighthouse
    # LHCI enforces ≥0.95 for performance, accessibility, best practices on /, /work, /mind
```

**Type & rhythm conformance** — screenshot `/` at 1440×900 and measure it against the fixed thresholds. Require display/body ratio 5:1–10:1; eyebrow size in `[display/18, display/6]`; eyebrow-to-display gap within 10% of `0.35×` rendered display size; section interval ≥2.5× the largest intra-block gap. Adjust only `@theme` values, never layout/colors/imagery, to correct misses.

## Assumptions & contingencies

- **Sanity Studio is the approved CMS.** Pages consume committed typed JSON through `src/content/index.ts`; the separately hosted Studio writes Sanity documents, and publish triggers a build-time pull plus Azure deployment. No page performs runtime CMS requests.
- **Owner content is a pre-launch input, not a prerequisite for this plan review.** When execution is requested later, build the Sanity schemas and typed content boundary first; the owner may then populate name, approved name break, role, one-liner, location, public email, 2–5 NOW items, factual projects, 5–9 interests, 6–14 public mind nodes, and links in Studio. Before that content exists, only private shell/empty-state verification is valid—no public deployment, type-and-rhythm conformance sign-off, or claim that the personal site is complete.
- **Five conceptual windows and their names are approved.** Keep INDEX / PRACTICE / CURIOSITY / TOPOLOGY / REACH and the Mind graph; do not simplify or rename them during implementation.
- **Exploration is the primary action.** Contact remains one equal window, not a sticky CTA or conversion funnel.
- **Normal motion is expressive but disciplined.** Each page gets only the named signature interaction; reduced-motion behavior remains mandatory.
- **REACH displays the full public email.** Keep the scramble reveal, `mailto:` link, and Copy button; do not replace them with a form or obfuscation.
- **Azure Static Web Apps Free tier is the deployment target.** If account policy later mandates App Service, deploy the same `dist/` and port fallback/header rules to `web.config`; do not redesign the application.
- **Deployment configuration can be completed without credentials; live deployment cannot.** The owner supplies the Azure deployment token, Sanity identifiers, and repository-dispatch token through service secret stores only.
- **Dark mode ships with an art-directed light first visit.** If OS-following behavior is selected later, only `public/theme-init.js` changes.
- **The calibrated numbers are a craft benchmark, not a visual target.** Purple gradients, AI/stock hero art, pill navs, and centered heroes remain banned; only the measured type scale, spacing rhythm, and named motion devices carry over.
