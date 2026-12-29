import { motion } from 'motion/react'
import { cn } from '@/lib/cn'
import { useArena } from '../model/ArenaSessionProvider'
import { markFor, responseFor, type QuestionMark } from '../model/session'

export const markTone: Record<QuestionMark, string> = {
  unanswered: 'bg-line-strong',
  selected: 'bg-ink-faint',
  correct: 'bg-success',
  incorrect: 'bg-danger',
}

const markLabel: Record<QuestionMark, string> = {
  unanswered: 'not answered',
  selected: 'answered',
  correct: 'correct',
  incorrect: 'incorrect',
}

/** One tick per question; each tick jumps to its question. */
export function ProgressRuler({ className }: { className?: string }) {
  const { session, questionMap, goTo } = useArena()
  const total = session.questionIds.length
  const done = session.completedAt !== null
  const position = done ? 1 : (session.index + 1) / Math.max(total, 1)

  // Ticks thinner than a few pixels cannot be read or clicked; long sets show a plain bar instead.
  if (total > 40) {
    return (
      <div className={cn('min-w-0', className)} role="img" aria-label={`Question ${session.index + 1} of ${total}`}>
        <div className="h-1.5 overflow-hidden rounded-full bg-line-strong">
          <motion.div className="h-full origin-left rounded-full bg-ink" initial={false} animate={{ scaleX: position }} transition={{ type: 'spring', stiffness: 180, damping: 28 }} />
        </div>
      </div>
    )
  }

  return (
    <div className={cn('min-w-0', className)}>
      <ol className="flex h-4 items-center gap-[3px]" aria-label="Question progress">
        {session.questionIds.map((id, i) => {
          const mark = markFor(responseFor(session, id), questionMap.get(id))
          const current = i === session.index && !done
          return (
            <li key={id} className="flex h-full min-w-0 flex-1">
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Question ${i + 1}, ${markLabel[mark]}`}
                aria-current={current ? 'step' : undefined}
                className="group flex h-full w-full items-center"
              >
                <span
                  className={cn(
                    'block w-full rounded-full transition-[height,background-color] duration-200',
                    markTone[mark],
                    current ? 'h-3 bg-ink' : 'h-1.5 group-hover:h-2.5',
                  )}
                />
              </button>
            </li>
          )
        })}
      </ol>
      <div className="mt-1 h-px w-full bg-line" aria-hidden>
        <motion.div className="h-px bg-ink" initial={false} animate={{ width: `${position * 100}%` }} transition={{ type: 'spring', stiffness: 180, damping: 28 }} />
      </div>
    </div>
  )
}
