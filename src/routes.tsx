import type { RouteObject } from 'react-router'

import { RouteError, RouteLoading } from '@/components/RouteState'
import { RootLayout } from '@/layouts/RootLayout'

/**
 * The chrome route plus its six children. Every page is its own chunk through
 * React Router's lazy-module contract — each page module exports a named
 * `Component`, so no custom lazy wrapper exists anywhere. The window metadata
 * behind these paths lives in `@/lib/windows`; this table mirrors it exactly
 * and never duplicates names or numbers.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteError,
    HydrateFallback: RouteLoading,
    children: [
      { index: true, lazy: () => import('@/pages/Index') },
      { path: 'work', lazy: () => import('@/pages/Work') },
      { path: 'play', lazy: () => import('@/pages/Play') },
      { path: 'mind', lazy: () => import('@/pages/Mind') },
      { path: 'contact', lazy: () => import('@/pages/Contact') },
      { path: '*', lazy: () => import('@/pages/NotFound') },
    ],
  },
]
