/**
 * The single content boundary. Pages and components import content only from
 * here; this module performs no network calls, so the app builds and runs with
 * zero CMS credentials.
 *
 * The committed `*.json` seeds are the offline fallback source of truth. A later
 * phase replaces them via `npm run content:pull`, which overwrites these files
 * from the CMS in CI before `vite build`.
 *
 * `profile.email` is the single source of truth for the email address —
 * `ContactLink` deliberately excludes email so there is no duplicate truth.
 *
 * The seeds are structurally valid but intentionally empty: the owner's real
 * content has not been supplied yet, and nothing here may be invented.
 *
 * Casts are required because TypeScript infers `never[]` for an empty JSON
 * array and widens JSON string literals past the declared unions; casting
 * through the interfaces keeps the boundary typed without weakening them.
 */
import type { ContactLink, MindNode, Profile, Project, Pursuit } from './types';

import linksJson from './links.json';
import nodesJson from './nodes.json';
import profileJson from './profile.json';
import projectsJson from './projects.json';
import pursuitsJson from './pursuits.json';

export const profile = profileJson as Profile;
export const projects = projectsJson as Project[];
export const pursuits = pursuitsJson as Pursuit[];
export const nodes = nodesJson as MindNode[];
export const links = linksJson as ContactLink[];
