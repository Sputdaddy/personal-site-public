# Five Windows

A personal site template: five windows into what someone builds, how they think, and how to reach them. Each window has its own layout logic, all sharing one type, grid, palette and motion system.

Vite + React 19 + TypeScript + Tailwind v4 + shadcn/ui, animated with Motion, content authored in Sanity and baked in at build time, deployed to Azure Static Web Apps.

**This repository ships with no content.** The seeds are empty, every window renders a defined empty state, and the site builds and runs as-is. Fill it with your own.

## The five windows

| # | Window | Route | Holds |
|---|---|---|---|
| 01 | INDEX | `/` | Masthead — name, role, and what is current |
| 02 | PRACTICE | `/work` | Professional work, one panel per project |
| 03 | CURIOSITY | `/play` | Interests and pursuits, densely packed |
| 04 | TOPOLOGY | `/mind` | Ideas, tools and habits as a connected graph |
| 05 | REACH | `/contact` | Public email and links |

Any other path renders `VOID`. The window table lives in `src/lib/windows.ts` and is the single source for paths, names, numbers and descriptions — the router, nav, index rows, eyebrows and route-wipe label all read from it. Rename a window there and it changes everywhere.

## Quick start

Requires Node 22.

```bash
npm ci
npm run dev
```

That runs with empty content. The build never needs network access or credentials.

## Making it yours

You have two ways to supply content. Both write the same five JSON files.

### Option A — edit the JSON directly

Open `src/content/` and fill in:

| File | Shape |
|---|---|
| `profile.json` | name, role, oneLiner, now[], location, email |
| `projects.json` | slug, title, org, role, period, summary, impact[], stack[], href? |
| `pursuits.json` | slug, title, kind, blurb, weight, href?, image? |
| `nodes.json` | slug, title, kind, body, connections[], x, y |
| `links.json` | label, href, kind |

The exact types are in `src/content/types.ts`. Pages import content only through `src/content/index.ts` and never make a runtime request, so whatever is in these files at build time is what ships.

### Option B — author in Sanity

The `studio/` directory is an independent Sanity Studio whose schemas mirror those types exactly.

```bash
cd studio
npx sanity login
npx sanity organizations create --name "Your Name"    # only if you have none
npx sanity projects create "your-site" --organization <org-id>
npx sanity datasets create production --visibility private
npx sanity tokens create "ci-content-pull" --role viewer
```

Copy `.env.example` to `.env` at the repository root and fill in the project ID, dataset and read token; copy `studio/.env.example` to `studio/.env` for the Studio's own two variables. Then:

```bash
npm run content:pull   # Sanity -> src/content/*.json
cd studio && npm run dev   # edit content locally
```

A public dataset needs no token; a private one does. Content is pulled at **build time only** — the deployed site never calls Sanity, so the CMS can disappear and the site keeps serving.

## Content rules

Copy is held to a contract, and the empty states are deliberate:

- `oneLiner` 60–140 characters; `now` 2–5 items of 20–80 characters
- Project summaries 100–240 characters with 1–4 impact items
- Pursuit blurbs 60–160 characters; `weight` of 1, 2 or 3 controls grid span only
- Mind node bodies 100–500 characters; `x`/`y` are normalized 0–1 coordinates; `connections` reference other node slugs
- Empty collections render `NO ENTRIES` rather than placeholder copy

## Quality gates

Every gate is executable and runs in CI before deployment:

```bash
npm run typecheck        # tsc -b
npm run lint             # eslint, zero warnings tolerated
npm run check:bans       # art-direction contract, see below
npm run check:budget     # <180 kB gzipped per JS chunk, <28 kB initial CSS
npm run check:secrets    # no credential names or literals in dist/
npm run check:audit      # no high or critical dependency advisories
npm run audit:lighthouse # >=0.95 performance, accessibility, best practices
```

`check:bans` enforces the art direction the eye cannot police on every commit: no Inter as the display face, no gradients, no emoji used as icons, no centered-everything layouts, no stock-photo hosts, no inline motion timings (all timing comes from `src/lib/motion.ts`), Lucide-only icons at a fixed stroke and size, and no JSON imports outside the content boundary.

If you fork this and want a different look, change the tokens in `src/styles/app.css` and the timings in `src/lib/motion.ts` — not the components.

## Deployment

`.github/workflows/azure-static-web-apps.yml` runs the full gate battery on every push to `main`, then uploads `dist/` to Azure Static Web Apps. Actions are SHA-pinned and the job runs with least-privilege permissions.

Repository secrets:

| Secret | Required | Purpose |
|---|---|---|
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | yes | Deployment credential |
| `SANITY_PROJECT_ID` | no | Enables the build-time content pull |
| `SANITY_DATASET` | no | Defaults to `production` |
| `SANITY_READ_TOKEN` | no | Required only for a private dataset |

Without the Sanity secrets the workflow skips the pull and builds from the committed JSON, which is a perfectly good way to run this.

Response headers, CSP, cache rules and the SPA fallback are defined in `public/staticwebapp.config.json`, which Vite copies into `dist/`.

## Design documents

- `PLAN.md` — the execution spec: structure, steps, gates, verification
- `DESIGN.md` — the design system: type, grid, palette, motion, per-window layout
- `PHASING.md` — how the build was phased and what each phase had to prove

## Versioning

`CHANGELOG.md` records notable changes. MINOR for visible changes, PATCH for fixes.
