import { useStudy } from '@/app/providers/StudyProvider'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { summarize } from '@/features/arena/model/session'
import { DEFAULT_TARGET_ACCURACY } from '@/features/mastery/model/computeMastery'
import { useMastery, useStreak } from '@/features/mastery/model/useMastery'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/format'

/** Sidebar footer: deck accuracy against target, streak and the live session. */
export function ProgressSummary() {
  const { deck } = useStudy()
  const { session, questionMap } = useArena()
  const mastery = useMastery()
  const { streak, studiedToday } = useStreak()
  const live = summarize(session, questionMap, Date.now())
  const target = deck.targetAccuracy ?? DEFAULT_TARGET_ACCURACY
  const days = 7
  const lit = Math.min(streak, days)
  return (
    <section aria-label="Progress summary" className="space-y-3.5 rounded-lg border border-line bg-surface p-3.5">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-xs font-medium text-ink-muted">Deck accuracy</h2>
          <span className="font-mono text-[13px] font-medium tabular">{mastery ? formatPercent(mastery.overall) : '–'}</span>
        </div>
        <div className="relative mt-2 h-1.5 rounded-full bg-recessed-strong" aria-hidden>
          <div className="h-full rounded-full bg-ink" style={{ width: `${(mastery?.overall ?? 0) * 100}%` }} />
          <div className="absolute -top-1 h-3.5 w-px bg-ink-muted" style={{ left: `${target * 100}%` }} title="Target" />
        </div>
        <p className="mt-1.5 text-[11px] text-ink-faint">
          {mastery ? `${mastery.answered} answered, target ${formatPercent(target)}` : `No answers yet, target ${formatPercent(target)}`}
        </p>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-ink-muted">{streak ? `${streak}-day streak` : 'No streak yet'}</span>
        <span className="flex gap-1" aria-hidden>
          {Array.from({ length: days }, (_, i) => {
            // Rightmost square is today; when today has no study yet the streak ends one square earlier.
            const offset = studiedToday ? 0 : 1
            const on = i >= days - lit - offset && i < days - offset
            return <span key={i} className={cn('size-2 rounded-[2px]', on ? 'bg-ink-muted' : 'bg-recessed-strong')} />
          })}
        </span>
      </div>
      <p className="border-t border-line pt-3 text-xs text-ink-muted">
        This session: <span className="font-medium text-ink tabular">{live.answered}</span> answered,{' '}
        <span className="font-medium text-ink tabular">{live.correct}</span> correct
      </p>
    </section>
  )
}
