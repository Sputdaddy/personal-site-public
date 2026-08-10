import { useSyncExternalStore } from 'react'

/**
 * The breakpoints and pointer kinds JS has to ask about, in the same form the
 * CSS asks it.
 *
 * `MD` mirrors Tailwind's `md:` variant. Several compositions are genuinely
 * different below it — not narrower, different — so the decision cannot live in
 * CSS alone: the `/work` rail, the `/mind` graph and `OccludedType`'s overlap
 * each have to know which composition they are rendering.
 */
export const MD = '(min-width: 48rem)'

/** A pointer that cannot hover, so pointer-tracked motion has nothing to track. */
export const COARSE_POINTER = '(pointer: coarse)'

interface QueryStore {
  subscribe: (onChange: () => void) => () => void
  getSnapshot: () => boolean
}

/**
 * One store per query string, created on first use.
 *
 * `useSyncExternalStore` compares `subscribe` and `getSnapshot` by identity, so
 * they must survive re-renders; caching them per query keeps every caller of
 * the same query on one `MediaQueryList` instead of one per component instance.
 * The list itself is created lazily so importing this module touches no DOM.
 */
const stores = new Map<string, QueryStore>()

function storeFor(query: string): QueryStore {
  const cached = stores.get(query)
  if (cached) return cached

  let list: MediaQueryList | undefined
  const listFor = () => (list ??= window.matchMedia(query))

  const store: QueryStore = {
    subscribe: (onChange) => {
      const media = listFor()
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    getSnapshot: () => listFor().matches,
  }

  stores.set(query, store)
  return store
}

/**
 * Read a media query as state.
 *
 * Subscribed rather than sampled: a value read once on mount goes stale the
 * moment a phone rotates or a window is dragged between displays, and the
 * compositions that depend on this are too different to let that happen.
 */
export function useMediaQuery(query: string): boolean {
  const store = storeFor(query)
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
