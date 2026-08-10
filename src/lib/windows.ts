/**
 * The fixed window route table (PLAN.md Step 2). This is the single source for
 * which paths exist, what each window is called, its two-digit number, and the
 * one line that describes it — routes.tsx builds the router from it, Nav renders
 * its links from it, `/` renders its index rows from it, and the RootLayout wipe
 * looks the departing label up through it.
 *
 * Window names and descriptions are structural UI labels (chrome) about the site
 * itself, not owner content, so they live here rather than behind the content
 * boundary.
 */
export interface WindowRoute {
  /** Canonical URL path ('/' … '/contact', '*' for VOID). */
  path: string
  /** The window's display name in mono uppercase chrome. */
  name: string
  /** One-based window number; rendered as a two-digit label. */
  index: number
  /** What the window holds — the description column of the `/` index rows. */
  description: string
}

export const windows: readonly WindowRoute[] = [
  {
    path: '/',
    name: 'INDEX',
    index: 1,
    description: 'The masthead — name, role, and what is current.',
  },
  {
    path: '/work',
    name: 'PRACTICE',
    index: 2,
    description: 'Professional work, one panel per project.',
  },
  {
    path: '/play',
    name: 'CURIOSITY',
    index: 3,
    description: 'Interests and pursuits, densely packed.',
  },
  {
    path: '/mind',
    name: 'TOPOLOGY',
    index: 4,
    description: 'Ideas, tools and habits as a connected graph.',
  },
  { path: '/contact', name: 'REACH', index: 5, description: 'Public email and links.' },
] as const

/** The wildcard route's window. Unnumbered: it is outside the five. */
export const voidWindow: WindowRoute = {
  path: '*',
  name: 'VOID',
  index: 0,
  description: 'This window does not exist.',
}

/** Resolve a browser pathname using router-style matching; unknown paths are VOID. */
export function windowForPathname(pathname: string): WindowRoute {
  const normalizedPathname = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  return windows.find((window) => window.path === normalizedPathname) ?? voidWindow
}

/** Two-digit window number (`1` → `'01'`), shared by Nav and every Eyebrow. */
export function windowNumber(index: number): string {
  return String(index).padStart(2, '0')
}
