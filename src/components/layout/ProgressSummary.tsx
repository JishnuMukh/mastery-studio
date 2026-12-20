import { useStudy } from '@/app/providers/StudyProvider'
import { demoMastery } from '@/data/demo'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { summarize } from '@/features/arena/model/session'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/format'

/** Sidebar footer: deck mastery against target, streak and the live session. */
export function ProgressSummary() {
  const { deck } = useStudy()
  const { session, questionMap } = useArena()
  const mastery = demoMastery[deck.id]
  const live = summarize(session, questionMap, Date.now())
  if (!mastery) return null
  const days = 7
  return (
    <section aria-label="Progress summary" className="space-y-3.5 rounded-lg border border-line bg-surface p-3.5">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-xs font-medium text-ink-muted">Deck mastery</h2>
          <span className="font-mono text-[13px] font-medium tabular">{formatPercent(mastery.overall)}</span>
        </div>
        <div className="relative mt-2 h-1.5 rounded-full bg-recessed-strong" aria-hidden>
          <div className="h-full rounded-full bg-ink" style={{ width: `${mastery.overall * 100}%` }} />
          <div className="absolute -top-1 h-3.5 w-px bg-ink-muted" style={{ left: `${mastery.targetAccuracy * 100}%` }} title="Target" />
        </div>
        <p className="mt-1.5 text-[11px] text-ink-faint">Target {formatPercent(mastery.targetAccuracy)} (sample data)</p>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-ink-muted">{mastery.streakDays}-day streak</span>
        <span className="flex gap-1" aria-hidden>
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className={cn('size-2 rounded-[2px]', i >= days - mastery.streakDays ? 'bg-ink-muted' : 'bg-recessed-strong')} />
          ))}
        </span>
      </div>
      <p className="border-t border-line pt-3 text-xs text-ink-muted">
        This session: <span className="font-medium text-ink tabular">{live.answered}</span> answered,{' '}
        <span className="font-medium text-ink tabular">{live.correct}</span> correct
      </p>
    </section>
  )
}
