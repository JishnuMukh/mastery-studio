import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'

/** Slightly uneven strokes, the same every time. */
const wobble = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 1.3

/** The daily goal as pencil tallies in fives: the fifth stroke crosses the other four. */
export function TallyMarks({ value, goal, className, height = 34 }: { value: number; goal: number; className?: string; height?: number }) {
  const reduced = useReducedMotion()
  const shown = Math.min(value, goal)
  const groups = Math.ceil(goal / 5)
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2.5', className)} role="img" aria-label={`${shown} of ${goal} questions today`}>
      {Array.from({ length: groups }, (_, g) => {
        const inGroup = Math.min(5, goal - g * 5)
        return (
          <svg key={g} viewBox="0 0 48 34" height={height} width={(height / 34) * 48} fill="none" strokeLinecap="round" aria-hidden>
            {Array.from({ length: inGroup }, (_, i) => {
              const n = g * 5 + i
              const slash = i === 4
              const d = slash
                ? `M${2 + wobble(n, 1)} ${27 + wobble(n, 2)}L${46 + wobble(n, 3)} ${7 + wobble(n, 4)}`
                : `M${8 + i * 10 + wobble(n, 1)} ${4 + wobble(n, 2)}Q${8 + i * 10 + wobble(n, 5) * 1.4} 17 ${8 + i * 10 + wobble(n, 3)} ${30 + wobble(n, 4)}`
              const on = n < shown
              return (
                <g key={i}>
                  <path d={d} stroke="currentColor" strokeWidth={2} opacity={0.22} />
                  {on ? (
                    <motion.path
                      d={d}
                      stroke="currentColor"
                      strokeWidth={3.4}
                      initial={reduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.22, delay: Math.min(i, 5) * 0.03, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ) : null}
                </g>
              )
            })}
          </svg>
        )
      })}
    </div>
  )
}
