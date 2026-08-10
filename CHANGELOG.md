# Changelog

All notable changes to this template are recorded here, newest first.

## Versioning

This project uses a simplified [semantic versioning](https://semver.org) scheme:

- **MINOR** (`0.x.0`) — a visible change: a new interaction, a renamed window, a layout change.
- **PATCH** (`0.0.x`) — a fix to something already shipped.

Every version has a matching git tag and a GitHub release.

## [1.0.0] — 2026-08-10

### Added

- Five windows with distinct layout logic over one type, grid, palette and motion system: masthead, project rail, dense pursuit grid, interactive node graph, and a contact window with a scramble-reveal email.
- Typed content boundary with committed JSON seeds, so the site builds with no network access, no credentials, and no CMS.
- Optional Sanity Studio with schemas mirroring the content types exactly, plus a build-time pull that supports public and private datasets.
- Executable quality gates: type checking, linting, an art-direction ban contract, JS and CSS budgets, a build-output secret scan, dependency audits, and Lighthouse thresholds.
- Azure Static Web Apps deployment via GitHub Actions with SHA-pinned actions, least-privilege permissions, and a hardened header and CSP configuration.
- Reduced-motion behaviour throughout, keyboard-operable navigation and node graph, and defined empty states for every window.
