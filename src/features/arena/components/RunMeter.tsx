import { Coins, Flame, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Tip } from '@/components/ui/Tooltip'
import { RUN_TIERS, runMultiplier, runTier, toNextTier } from '@/features/rewards/model/ink'
import { cn } from '@/lib/cn'
import { useArena } from '../model/ArenaSessionProvider'
import { STRIKES } from '../model/session'

/** Right answers in a row, and how close the next multiplier is. */
export function RunMeter() {
  const { run, session } = useArena()
  if (session.mode === 'exam') return null
  const tier = runTier(run)
  const from = RUN_TIERS[tier - 1]?.at ?? 0
  const to = RUN_TIERS[tier]?.at
  const left = toNextTier(run)
  const multiplier = runMultiplier(run)
  return (
    <Tip label={left ? `${left} more in a row for ×${RUN_TIERS[tier]!.multiplier} ink. A miss drops one step` : 'Top multiplier. A miss drops one step'}>
      <div
        tabIndex={0}
        role="img"
        className={cn(
          'flex h-8 shrink-0 items-center gap-2 rounded-full border px-2.5 text-[0.8125rem] transition-colors duration-300',
          tier === 3 ? 'border-gold-line bg-gold text-[oklch(0.24_0.03_70)]' : tier > 0 ? 'border-pigment bg-pigment text-pigment-fg' : 'border-line text-ink-muted',
        )}
        aria-label={`Run of ${run}, ink times ${multiplier}`}
      >
        <Flame className="size-3.5" aria-hidden />
        <motion.span key={run} initial={{ y: run ? -5 : 0, opacity: run ? 0.4 : 1 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }} className="font-semibold tabular">
          {run}
        </motion.span>
        {to ? (
          <span className="hidden gap-[3px] sm:flex" aria-hidden>
            {Array.from({ length: to - from }, (_, i) => (
              <span key={i} className={cn('size-1.5 rounded-full bg-current transition-opacity', i < run - from ? 'opacity-100' : 'opacity-25')} />
            ))}
          </span>
        ) : null}
        {tier ? <span className="font-semibold tabular">×{multiplier}</span> : null}
      </div>
    </Tip>
  )
}

/** Gauntlet: three misses, drawn as crosses. */
export function Strikes() {
  const { misses, score } = useArena()
  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
      <p className="text-[0.8125rem] text-ink-muted">
        <span className="max-sm:sr-only">Score</span> <span className="font-serif text-[1.35rem] leading-none text-ink tabular">{score}</span>
      </p>
      <span className="flex gap-1" role="img" aria-label={`${misses} of ${STRIKES} misses used`}>
        {Array.from({ length: STRIKES }, (_, i) => (
          <motion.span
            key={`${i}-${i < misses}`}
            initial={i < misses ? { scale: 1.8, rotate: -20 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={cn('grid size-6 place-items-center rounded-md border', i < misses ? 'border-danger bg-danger-soft text-danger' : 'border-line text-line-strong')}
          >
            <X className="size-4" strokeWidth={i < misses ? 3 : 1.5} aria-hidden />
          </motion.span>
        ))}
      </span>
    </div>
  )
}

/** Wager: chips won or lost so far this round. */
export function ChipCount() {
  const { chips } = useArena()
  return (
    <p className="flex shrink-0 items-center gap-1.5 text-[0.8125rem] text-ink-muted">
      <Coins className="size-4 text-gold-ink" aria-hidden />
      <motion.span key={chips} initial={{ y: -5, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.22 }} className={cn('font-semibold tabular', chips < 0 ? 'text-danger' : 'text-ink')}>
        {chips}
      </motion.span>
      <span className="max-sm:sr-only">{Math.abs(chips) === 1 ? 'chip' : 'chips'}</span>
    </p>
  )
}
