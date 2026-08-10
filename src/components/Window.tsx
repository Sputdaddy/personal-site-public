import type { ReactNode } from 'react'

import { Eyebrow } from '@/components/Eyebrow'
import { Shell, ShellArea } from '@/components/Shell'
import { WindowFrame } from '@/components/WindowFrame'
import { cn } from '@/lib/utils'
import { windowForPathname } from '@/lib/windows'

/**
 * The chrome every window shares: the drawn frame with its two-digit index, the
 * section rhythm, and the `WINDOW nn — NAME` eyebrow above the display line.
 *
 * It exists so the six pages cannot disagree about their own frame. The index
 * and the name both resolve from `@/lib/windows` through the route's own path,
 * so a page states which window it is exactly once and never restates the
 * number or the label the router and the nav already know.
 *
 * The path is a prop rather than `useLocation()` on purpose: during a route wipe
 * the departing page is still mounted while the location has already changed,
 * and a page that read the live location would relabel itself mid-transition.
 *
 * Everything below the eyebrow is the page's own composition — the wrapper
 * imposes no measure and no placement, because the five windows deliberately
 * do not share one. `Eyebrow` carries its own `0.35×` display clearance, so the
 * page's heading follows it directly.
 */
export function Window({
  path,
  children,
  className,
}: {
  path: string
  children: ReactNode
  className?: string
}) {
  const route = windowForPathname(path)

  return (
    <WindowFrame index={route.index}>
      <div className={cn('py-[var(--space-section)]', className)}>
        <Shell>
          <ShellArea placement="primary">
            <Eyebrow index={route.index} name={route.name} />
          </ShellArea>
        </Shell>
        {children}
      </div>
    </WindowFrame>
  )
}
