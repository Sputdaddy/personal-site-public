import type { ElementType } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { dur, ease, stagger } from '@/lib/motion'

/**
 * Display type that rises into place one line at a time.
 *
 * `text` is split on `\n`, so line breaks are authored content, not a
 * measurement guess — the owner decides where a name breaks and the mask
 * follows.
 *
 * Each line sits in an `overflow-hidden` mask padded `0.08em` on the block
 * axis with a matching negative block margin. Instrument Serif at
 * `--leading-display: 0.90` overshoots its line box; without the padding the
 * mask shears ascenders and descenders, and without the negative margin that
 * padding would push every line apart and destroy the 0.90 leading.
 */
export function RevealText({
  text,
  as: Component = 'span',
  delay = 0,
  className,
}: {
  text: string
  as?: ElementType
  delay?: number
  className?: string
}) {
  const reduced = useReducedMotion()

  return (
    <Component className={className}>
      {text.split('\n').map((line, i) => (
        <span key={`${i}:${line}`} className="block overflow-hidden py-[0.08em] -my-[0.08em]">
          {reduced ? (
            // Not a zeroed animation but no animation at all: the line renders
            // untransformed, so reduced motion leaves `transform: none` behind
            // rather than an identity matrix.
            <span className="block">{line}</span>
          ) : (
            <m.span
              className="block"
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: dur.md, ease: ease.out, delay: delay + i * stagger }}
            >
              {line}
            </m.span>
          )}
        </span>
      ))}
    </Component>
  )
}
