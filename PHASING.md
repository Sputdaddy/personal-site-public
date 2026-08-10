# Implementation Phasing — Personal Site ("Five Windows")

**Status:** Draft for sign-off — no development begins until this phasing is approved.
**Source:** `PLAN.md` — this document sequences that plan into 5 phases; it changes nothing in the plan itself.
**Rule:** each phase ends at a review gate. Work on a phase starts only after the previous gate passes. No later-phase scope is pulled forward; later phases may integrate with or modify earlier artifacts, but every previously passed gate must remain green.

## Phase map

| # | Phase | Plan steps | Depends on | Exit gate (summary) |
|---|---|---|---|---|
| 1 | Foundation — scaffold + design system | 1, 3, content-boundary slice of 4, + `public/staticwebapp.config.json` (from 8) | Plan (Step 0 calibration is DONE) | Scaffold smoke recorded; `typecheck`/`lint`/`build` exit 0; scratch render shows type ramp, both themes, every primitive |
| 2 | Shell — routing, transitions, navigation | 2 | 1 | Five window routes + `VOID` render; desktop/mobile nav works; wipe + reduced-motion crossfade |
| 3 | Content & CMS | remainder of 4 | 1 (independent of 2) | Build offline-safe from committed seeds; `content:pull` refreshes all 5 JSONs; Studio works locally |
| 4 | The five windows | 5, 6, 7 | 2, 3 | Behavioral gates 1–6 pass against `dist` with required evidence |
| 5 | Ship — policy gates, CI/CD, deployment, proof | remainder of 8, 9 | 1–4 | Every Verification gate passes; site live on Azure SWA; type & rhythm conformance |

The plan allows Steps 2–4 to run in parallel once the Step 1 skeleton exists. The sequential order above is chosen so each gate reviews one coherent slice. Phase 1 establishes the typed content boundary and requires a real, owner-approved `Profile` seed so `Footer` and `Nav` never use temporary identity literals. Phase 3 then completes the remaining owner content and CMS operations before page implementation. Hosted Studio, CORS, webhook activation, and all deployment credentials remain Phase 5 launch work.

---

## Phase 1 — Foundation: scaffold + design system

**Goal.** A buildable, verifiable app that embodies the design system and establishes the minimal typed content dependency needed by shared chrome, with no application routes.

**Scope — Step 1 (scaffold):**
- `npm create vite@latest . -- --template react-ts`; install runtime deps (`react-router`, `motion`, `@sanity/client`, `@sanity/image-url`, `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`) and dev deps (`tailwindcss`, `@tailwindcss/vite`, `@types/node`, `@axe-core/cli`, `@lhci/cli`).
- Fonts: `@fontsource/instrument-serif`, `@fontsource-variable/space-grotesk`, `@fontsource-variable/jetbrains-mono` — verify each with `npm view <pkg> version` first; documented fallback to `@fontsource/space-grotesk` (weights 400/500/700) if the variable package does not exist.
- `vite.config.ts`: `react()` + `tailwindcss()` plugins, alias `@` → `./src`, `build.target: 'es2022'`, `build.sourcemap: false`.
- `tsconfig.app.json`: `baseUrl`, `paths { "@/*": ["./src/*"] }`, `resolveJsonModule: true`; `tsconfig.json` stays the solution-style reference file.
- shadcn init: style `new-york`, base `neutral`, CSS variables **yes**; add only `button`, `sheet`, `badge`.
- Rename `src/index.css` → `src/styles/app.css`, update the import in `src/main.tsx`. Scripts include `"typecheck": "tsc -b"` and `"lint": "eslint . --max-warnings=0"`.

**Scope — Step 4 content foundation (dependency slice):**
- Create `src/content/types.ts` with the exact plan interfaces, one committed JSON seed per type, and `src/content/index.ts` exporting `profile`, `projects`, `pursuits`, `nodes`, and `links`. Pages and chrome may import content only from this boundary; no runtime network calls.
- Before this phase can pass, the owner supplies a real `Profile` seed satisfying every required `Profile` field and copy constraint. Collection seeds may remain empty until Phase 3, so no temporary names, invented biography, lorem ipsum, or stock URLs enter the shell. `Footer` consumes `profile.name` through this boundary.
- Before design-system edits begin, record the Step 1 checkpoint: `npm run build` exits 0 and `npm run dev` serves the untouched Vite starter through `src/styles/app.css`.

**Scope — Step 3 (design system):**
- The single `@theme` block in `src/styles/app.css`, exact tokens from the plan (type scale, leading/tracking, spacing, `--measure`); shadcn variable *names* kept, their *values* overwritten — no parallel color set.
- Art-directed themes: light first visit; `.dark` swaps ink/paper/ash/accent/rule per plan; `public/theme-init.js` blocking external head script applying stored `window-theme`; footer toggle persists it; OS preference never consulted; reduced-motion preference always honored.
- Global typography and focus rules: exactly one `<h1>` per route (later), `:focus-visible` accent outline, mono UI/meta/eyebrows, Instrument Serif displays, flat fills only (no authored gradients anywhere).
- Primitives (all in `src/components/`): `GrainOverlay`, `RevealText`, `WindowFrame`, `Magnetic`, `Reveal`, `Eyebrow`, `ScrollCue`, `OccludedType`, `Shell`, `Footer`; `src/lib/motion.ts` as the single motion truth (`ease`, `dur`, `spring`, `stagger`) plus named exports for every additional specified timing, including the 0.42s route wipe, 0.15s route crossfade, 40ms frame-edge delay, 1.8s ScrollCue loop, 900ms email scramble, and 1.6s copy feedback. Components, layouts, and pages import these values instead of embedding timing literals. `MotionProvider` supplies the `[data-motion="reduced"]` observable contract and CSS that zeroes animation durations under it; `buttonVariants` is extended with the `pill` variant (44px target, mono uppercase label, hairline border, accent hover; the filled default variant is never rendered).
- `public/staticwebapp.config.json` authored now (navigationFallback + globalHeaders incl. CSP + cache routes) — verified at Phase 5.

**Exit criteria (Phase 1 gate):**
- The recorded scaffold checkpoint proves `npm run build` exited 0 and `npm run dev` served the untouched starter through the new CSS entry before design-system work began.
- On the completed phase, `npm run typecheck`, `npm run lint`, and `npm run build` all exit 0; `dist/` contains `index.html` and `staticwebapp.config.json`.
- A temporary scratch render at the app root (not a router route) shows the type scale ramp, both themes, and each primitive.
- Shared chrome reads the real owner-approved profile through `src/content/index.ts`; no identity literal is duplicated in a component.
- `[data-motion="reduced"]` zeroes all transition/animation durations; authored source contains no `gradient(`.

**Excluded:** application routing, page content, CMS transport/population, CI/CD, Lighthouse, live deployment.

---

## Phase 2 — Shell: routing, transitions, navigation

**Goal.** The chrome and motion machinery every window shares, with placeholder page headings.

**Scope — Step 2:**
- `src/main.tsx` mounts `<RouterProvider>`; `src/routes.tsx` defines the chrome route `{ path: '/', Component: RootLayout, children: [...] }` and the wildcard; every page module exports `export function Component(): JSX.Element` and is loaded via `lazy: () => import('@/pages/<Name>')` — each window its own chunk, no custom lazy wrapper. Route table (fixed): `/` INDEX, `/work` PRACTICE, `/play` CURIOSITY, `/mind` TOPOLOGY, `/contact` REACH, `*` VOID.
- `RootLayout`: `<SkipLink/>`, `<Nav/>`, `<main id="main">`, `<Footer/>`, `<GrainOverlay/>`; `<AnimatePresence mode="wait" initial={false}>` with `m.div key={location.pathname}`.
- Wipe spec: exit = solid `--paper` panel wipes up from bottom (`clipPath` inset bottom 100%→0), 0.42s `ease.inOut`, window name centered in mono uppercase with `0.24em` tracking; enter = panel continues off (inset top 0→100%), 0.42s, page content runs its own reveal; reduced motion = 0.15s opacity crossfade, no panel. The layout imports the named route-wipe and crossfade values from `src/lib/motion.ts`. Panel + label `aria-hidden="true"`. Scroll restoration to top on every pathname change before reveal.
- `Nav`: left-aligned, top-pinned. `md`+: name hard-left, five mono window links hard-right, full-bleed hairline beneath; `aria-current="page"` with `::after` underline `scaleX(0→1)` (`dur.sm`, `ease.out`); no `layoutId`. Past 96px scroll: monogram + 92%-opaque paper fill. Below `md`: monogram + mono `MENU` button (44×44 target) opening the shadcn `Sheet` from the right with numbered links; link selection closes before navigation; Escape/outside-click close; Radix restores focus to `MENU`.
- Page modules render their placeholder headings (display title only; eyebrow/frame come later).

**Exit criteria (Phase 2 gate):**
- The five window routes and the wildcard render placeholder headings; missing path renders `VOID`.
- Desktop and mobile navigation both work; wipe plays between window routes; under reduced motion navigation crossfades with no panel.
- Focus is never trapped off-screen; `aria-current="page"` tracks the active route.

**Excluded:** real page content, CMS operations, and design refinement outside measured Phase 5 `@theme` conformance corrections.

---

## Phase 3 — Content & CMS

**Goal.** Complete the owner content, offline-safe seeds, Sanity pull path, and locally verifiable Studio package on top of Phase 1's typed content boundary.

**Scope — Step 4 remainder:**
- Keep the exact interfaces and `src/content/index.ts` boundary established in Phase 1. Populate the committed collection seeds so `profile`, `projects`, `pursuits`, `nodes`, and `links` are the fallback source of truth; pages never perform runtime content requests.
- **Owner content intake (required before this phase passes):** confirm the Phase 1 profile and approved name break; supply factual projects (100–240 char summaries, 1–4 impact items), 5–9 pursuits (60–160 char blurbs), 6–14 mind nodes (100–500 char bodies, normalized x/y), and links. The full copy contract remains first person, evidence-led, and owner-approved — never invented claims, lorem ipsum, or stock URLs.
- `scripts/content-pull.mjs`: `@sanity/client` (`projectId` from env, `dataset ?? 'production'`, `apiVersion: '2026-08-02'`, `useCdn: false`), one GROQ query per type, image resolution via `@sanity/image-url` (`?auto=format&fit=max&w=1600` + `metadata.lqip`), profile/email validation (reject empty), one warning per missing mind-node connection, stable-key-order writes. Script `"content:pull"`.
- Root `.env.example`: `SANITY_PROJECT_ID=`, `SANITY_DATASET=production` (public identifiers; no `VITE_` vars, no read token in the bundle).
- `studio/` independent package (`sanity` + `@sanity/vision`; `dev`/`deploy` scripts; `sanity.config.ts` via `SANITY_STUDIO_PROJECT_ID` / `SANITY_STUDIO_DATASET ?? 'production'`; schemas mirroring the interfaces exactly; `studio/.env.example`). Verify the Studio and schemas locally. Hosted deployment and CORS activation are Phase 5 launch work.
- Author the Sanity publish webhook configuration for `POST https://api.github.com/repos/<owner>/<repo>/dispatches` with `{"event_type":"cms-publish"}` and a repository-scoped fine-grained token (`Contents: write`), but do not create or store the token until Phase 5.

**Exit criteria (Phase 3 gate):**
- `npm run build` succeeds with no `.env` present (committed seeds only).
- With the two root Sanity variables set, `npm run content:pull` rewrites all five JSON files with no missing-profile/email errors and stable key order.
- Studio starts locally and all schemas load without validation errors; hosted deployment, CORS, token creation, and live webhook dispatch remain explicitly gated in Phase 5.

**Excluded:** page rendering of content, hosted Studio activation, webhook secrets, CI, application deployment.

---

## Phase 4 — The five windows

**Goal.** All five windows implemented to spec. Three independent tracks within the phase (parallel execution allowed — different files, no shared edits).

**Track A — Step 5: `/` (INDEX) and `/contact` (REACH)**
- `/`: `Eyebrow` `WINDOW 01 — INDEX`; name is the `<h1>` in display type, broken only at owner-approved points; `md`+: name in columns 1–9 inside `OccludedType`, ink `NOW` slab in columns 10–12 overlapping only the lower-right of the final name line; lede = `profile.role` wholly italic + `profile.oneLiner` roman; `ScrollCue` closes the first viewport; five window links with the 1:5:6 index/name/description split and accent-fill hover. Below `md`: natural name wrap, NOW slab stacks (no parallax/overlap), rows become two-line with 44px minimum targets.
- `/contact`: `<h1>Contact</h1>`; mono email link with `overflow-wrap: anywhere`, stable `aria-label` = `profile.email`, `aria-hidden` scramble layer resolving left-to-right over 900ms (reduced motion: final value immediately); pill copy button with `COPIED` for 1.6s in `aria-live="polite"`; both timings import their named exports from `src/lib/motion.ts`; Clipboard-API fallback = select + `SELECT + COPY`; contact links as a left-aligned mono column with Lucide icons.

**Track B — Step 6: `/work` (PRACTICE) and `/play` (CURIOSITY)**
- `/work`: `Eyebrow` `WINDOW 02 — PRACTICE` + `<h1>Practice</h1>`; horizontal rail via `ResizeObserver` (scrollDistance = track − viewport, section height = viewport + scrollDistance, progress → `x: 0 → -scrollDistance`, recompute on resize); panels show period, org, display title, summary, numbered impact, outline badges, `VIEW PROJECT` only when `href` exists; bottom rule scales with progress. Fallbacks: below `md`, reduced motion, or `scrollDistance === 0` → vertical stack, no excess height; `focusin` maps focused panel to the equivalent scroll offset in rail mode. Empty `projects` → `NO ENTRIES`.
- `/play`: `Eyebrow` `WINDOW 03 — CURIOSITY` + `<h1>Curiosity</h1>`; dense asymmetric grid (`grid-auto-flow: dense`, 12 columns, `grid-auto-rows: clamp(4rem, 8vw, 7rem)`); `weight` spans only (1 → 3×3, 2 → 4×4, 3 → 6×5), source order = reading/tab order; below `md` one column, automatic row height. Cards show kind, title, ≤3-line blurb; `href` cards are anchors with 44px targets, focus outline, parallax, fine-pointer tilt; image-free cards use clipped typographic glyphs (never placeholder art); images carry dimensions, alt, lazy decoding, LQIP.

**Track C — Step 7: `/mind` (TOPOLOGY)**
- `Eyebrow` `WINDOW 04 — TOPOLOGY` + `<h1>Topology</h1>`; `MindGraph` with one visible, accessible control per node: relative square canvas (`width: min(100%, 64rem); aspect-ratio: 1`), `aria-hidden` SVG for edges, absolutely positioned HTML node buttons at `x*100%`/`y*100%`, 44×44px minimum hit area, visible label, `aria-label`, focus ring; no hidden duplicate controls. Below `md`: visible ordered list, SVG hidden, DOM order = CMS order. ArrowRight/ArrowDown next, ArrowLeft/ArrowUp previous (wrapping); Tab normal. Mount: edges draw, nodes scale in; hover/focus accents node + neighbors, others dim to 0.22 (instant under reduced motion). Click/Enter opens shadcn `Sheet` (title, kind, body, connected-node buttons); selection swaps content without routing; Radix traps focus, restores to invoking node on close. <2 valid nodes → ordered list only; missing edges reported by `content:pull`.

**Exit criteria (Phase 4 gate)** — behavioral gates 1–6 from the plan, run against `dist` via `npm run preview`; retain the screenshots, accessibility trees, viewport measurements, focus observations, and sampled text as gate evidence:
1. Visit all five routes plus a missing path and capture each accessibility tree and screenshot: five distinct, off-center window compositions; `VOID` for missing.
2. `/` → `/work`: wipe label `PRACTICE`, `data-motion="full"`, final scroll position 0.
3. Reduced motion reload on `/`: `data-motion="reduced"`, RevealText transform `none`, static ScrollCue, no parallax/tilt/draw, navigation crossfades without a wipe panel.
4. `/work` at 1440×900 scroll 50% → negative X transform; at 390×844 → vertical stack, no X transform, no excess spacer height.
5. `/mind` keyboard: Tab to first node, ArrowRight advances, Enter opens the correctly titled Sheet, Escape closes and restores focus; at 390×844 the controls are a visible ordered list and the SVG is hidden.
6. `/contact` email sampled ~200ms vs ~1200ms: values differ, then settle exactly to `profile.email`; reduced motion shows the final value on first sample.

**Excluded:** axe, Lighthouse, type & rhythm conformance, live deployment (all Phase 5).

---

## Phase 5 — Ship: policy gates, CI/CD, deployment, proof

**Goal.** Executable policy gates, Azure deployment pipeline, and the full Step 9 proof. Nothing ships until every gate here passes.

**Scope — Step 8 remainder and external service activation:**
- `scripts/check-bans.mjs` (Inter in built CSS; any authored `gradient(`; Extended Pictographic in `src/components/**` and `src/pages/**` — content JSON excluded; `mx-auto text-center` in page-level classes; placeholder/stock hosts in `src/`).
- `scripts/check-budget.mjs` (site JS chunks < 180 kB gzipped; initial CSS < 28 kB gzipped).
- `scripts/check-secrets.mjs` (no `AZURE_STATIC_WEB_APPS_API_TOKEN`, `SANITY_PROJECT_ID`, `SANITY_DATASET`, `GITHUB_TOKEN`, `Bearer ` literals in `dist/assets/*`).
- `lighthouserc.cjs` (`npm run preview -- --host 127.0.0.1`, ready pattern `Local:`, URLs `/`, `/work`, `/mind`, `numberOfRuns: 1`, `preset: "desktop"`, performance/accessibility/best-practices ≥ 0.95); script `"audit:lighthouse": "lhci autorun"`.
- `.github/workflows/azure-static-web-apps.yml`: triggers push `main`, PRs against `main` (opened/synchronize/reopened/closed), `repository_dispatch: [cms-publish]`; `build_and_deploy` (pushes, dispatches, non-closed PRs): checkout → Node 22/npm cache → `npm ci` → optional `content:pull` from secrets → `typecheck` → `lint` → `build` → ban/budget/secret checks → `audit:lighthouse` → `Azure/static-web-apps-deploy@v1` (`upload`, `skip_app_build: true`, `app_location: "dist"`, `output_location: ""`, `api_location: ""`, deployment token, `repo_token`); `close_pull_request` calls the same action with `action: close`, no install/build. Build-dependent checks never run before `dist` exists.
- Deploy Studio to the hosted `*.sanity.studio` domain, add that domain to Sanity CORS with authenticated requests, create the repository-scoped webhook token in the Sanity secret store, and verify a publish emits `cms-publish` and triggers the workflow.
- **Owner inputs (required):** Azure Static Web Apps deployment token, Sanity project ID/dataset, Studio domain approval, and repository-dispatch token authorization — supplied only through service secret stores.

**Scope — Step 9 (proof):**
- Static gates: `typecheck`, `lint`, `build` (re-run on final code), `check:bans`, `check:budget`, `check:secrets` — all exit 0; no file edited to make a check pass.
- Quality gates: `npm exec axe` on `/`, `/work`, `/play`, `/mind`, `/contact` → 0 serious/critical; `npm run audit:lighthouse` ≥ 0.95 on all three assertions.
- Type & rhythm conformance: screenshot `/` at 1440×900 and measure it against the fixed thresholds — display/body ratio 5:1–10:1; eyebrow size in `[display/18, display/6]`; eyebrow→display gap within 10% of 0.35× rendered display size; section interval ≥ 2.5× the largest intra-block gap. Corrections may adjust **only** `@theme` values.
- Behavioral gates 1–7 re-run against the final build, including the no-env build, successful content refresh with Sanity variables, and rejection of an empty profile/email. Retain the same screenshots, accessibility trees, viewport measurements, focus observations, and sampled text as final evidence.
- Live deployment: push to `main` triggers a green workflow; verify the deployed site and repository state: the repository visibility the owner intends, default branch `main`, clean local working tree, the deployed implementation commit present, and the original `.gitignore`, `PLAN.md`, and `PHASING.md` still tracked alongside the application, Studio, scripts, and workflow.

**Exit criteria (Phase 5 gate):** every Verification command and behavioral gate passes; owner content is complete; Studio, CORS, and the publish webhook are live; the site is live on Azure Static Web Apps; the repository workflow is green with secrets set.

**Excluded:** nothing — this phase closes the loop.

---

## Cross-cutting constraints (bind every phase)

- **Ban list (plan Context):** no purple gradients — no gradients at all; no emoji as icons; Inter never the display face; no generic stock placeholders; no centered-everything page layouts.
- **Icons:** `lucide-react` only, stroke width 1.25, sizes 16/20/24.
- **Motion:** timing from `src/lib/motion.ts` only (no inline timing literals in components, layouts, or pages); reduced-motion behavior mandatory in every animated component.
- **Content:** owner-supplied only — no invented claims, no lorem ipsum, no stock URLs. A real `Profile` seed is required for the Phase 1 chrome; the remaining approved content is required for Phase 3. No public deployment, type-and-rhythm conformance sign-off, or completion claim is allowed before the full content set exists.
- **Owner inputs by phase:** Phase 1 → real Profile seed; Phase 3 → remaining content + Sanity project access; Phase 5 → Azure deployment token, Sanity identifiers, Studio/CORS approval, dispatch-token authorization (secret stores only).
- **Verification mapping:** static gates — Phase 1 (`typecheck`/`lint`/`build`) and Phase 5 (all static gates); behavioral gates 1–6 with evidence — Phase 4; behavioral gate 7 plus the full 1–7 rerun, axe, Lighthouse, and conformance — Phase 5.

## Sign-off

Approve: (a) the five phases and their order, (b) the scope boundaries per phase, (c) the exit criteria as gates. Amendments to this document require re-sign-off only if they change phase scope or order; task-level detail may be adjusted during execution without re-approval.
