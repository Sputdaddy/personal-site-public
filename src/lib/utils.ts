import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge only knows Tailwind's stock scales. Our `@theme` tokens are
 * custom, so without this extension it misreads type sizes as colours and
 * drops them: `twMerge('text-meta text-ink')` returns just `text-ink`.
 * Registering the token groups keeps real conflicts collapsing
 * (`text-body text-lede` -> `text-lede`) while preserving size + colour pairs.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['eyebrow', 'meta', 'body', 'lede', 'h3', 'h2', 'display'],
      leading: ['display', 'h2'],
      tracking: ['display', 'mono', 'eyebrow'],
      color: ['ink', 'paper', 'ash', 'accent', 'rule'],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
