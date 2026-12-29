import { Timer } from 'lucide-react'
import { useNow } from '@/hooks/useNow'
import { cn } from '@/lib/cn'
import { formatClock } from '@/lib/format'
import { useArena } from '../model/ArenaSessionProvider'
import { responseFor } from '../model/session'

/** Live clock for the current question plus the whole session. */
export function QuestionTimer({ showSession = true, className }: { showSession?: boolean; className?: string }) {
  const { session } = useArena()
  const running = session.runningSince !== null
  const now = useNow(running)
  const id = session.questionIds[session.index]
  const banked = responseFor(session, id).elapsedMs
  const live = running && session.runningSince !== null ? now - session.runningSince : 0
  const questionMs = banked + live
  const sessionMs = Object.values(session.responses).reduce((sum, r) => sum + r.elapsedMs, 0) + live

  return (
    <div className={cn('flex items-center gap-4', className)}>
      <div className="flex items-center gap-1.5" role="timer" aria-label={`Time on this question: ${formatClock(questionMs)}`}>
        <Timer className={cn('size-4', running ? 'text-ink-muted' : 'text-ink-faint')} aria-hidden />
        <span className={cn('font-mono text-[0.9375rem] font-medium tabular', running ? 'text-ink' : 'text-ink-muted')} aria-hidden>
          {formatClock(questionMs)}
        </span>
      </div>
      {showSession ? (
        <div className="hidden flex-col leading-tight sm:flex">
          <span className="text-[0.6875rem] text-ink-faint">Session</span>
          <span className="font-mono text-xs text-ink-muted tabular">{formatClock(sessionMs)}</span>
        </div>
      ) : null}
    </div>
  )
}
