import { Check, ChevronDown, X } from 'lucide-react'
import { Kbd, modKey } from '@/components/ui/Kbd'
import { cn } from '@/lib/cn'
import { useStudy } from '@/app/providers/StudyProvider'
import { useArena } from '../model/ArenaSessionProvider'
import { markLabel } from './ProgressRuler'
import { markFor, responseFor, type QuestionMark } from '../model/session'

const cellTone: Record<QuestionMark, string> = {
  unanswered: 'border-line text-ink-muted hover:border-line-strong',
  selected: 'border-ink-faint bg-recessed text-ink',
  correct: 'border-success-line bg-success-soft text-success',
  incorrect: 'border-danger-line bg-danger-soft text-danger',
}

/** Margin rail on wide screens: question map and key legend. */
export function QuestionMap() {
  const { state } = useStudy()
  const { session, questionMap, goTo, current } = useArena()
  const optionCount = current?.options.length ?? 4
  const done = session.completedAt !== null
  const wager = session.mode === 'wager'

  return (
    <div className="space-y-7">
      <section aria-labelledby="map-heading">
        <h2 id="map-heading" className="text-xs font-medium text-ink-muted">
          Questions
        </h2>
        <ol className="mt-2.5 grid grid-cols-5 gap-1.5">
          {session.questionIds.slice(0, 60).map((id, i) => {
            const mark = markFor(responseFor(session, id), questionMap.get(id))
            const current = i === session.index && !done
            const bookmarked = state.bookmarkedQuestions.includes(id)
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to question ${i + 1}, ${markLabel[mark]}${bookmarked ? ', bookmarked' : ''}`}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    'relative grid h-9 w-full place-items-center rounded-md border font-mono text-xs tabular transition-colors',
                    cellTone[mark],
                    current && 'border-ink shadow-[0_0_0_1px_var(--ink)]',
                  )}
                >
                  {i + 1}
                  {mark === 'correct' ? <Check className="absolute right-0.5 bottom-0.5 size-2.5" strokeWidth={3.5} aria-hidden /> : mark === 'incorrect' ? <X className="absolute right-0.5 bottom-0.5 size-2.5" strokeWidth={3.5} aria-hidden /> : null}
                  {bookmarked ? <span className="absolute top-0 right-1 h-2 w-1.5 bg-ink [clip-path:polygon(0_0,100%_0,100%_100%,50%_70%,0_100%)]" aria-hidden /> : null}
                </button>
              </li>
            )
          })}
        </ol>
        {session.questionIds.length > 60 ? <p className="mt-2 text-xs text-ink-muted">and {session.questionIds.length - 60} more</p> : null}
      </section>

      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[0.8125rem] font-medium text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          Keyboard shortcuts
          <ChevronDown className="size-3.5 transition-transform duration-200 group-open:rotate-180" aria-hidden />
        </summary>
        <dl className="mt-2.5 space-y-2 text-[0.8125rem] text-ink-muted">
          {(
            [
              [['1', String(optionCount)], 'Choose answer'],
              ...(wager ? [[['G', 'F', 'C'], 'Guess, fairly, certain']] : session.mode === 'exam' ? [] : [[['↵'], 'Check answer']]),
              [['Shift 1'], 'Cross out'],
              [optionCount < 5 ? ['5', '→'] : ['→'], 'Next question'],
              [['←'], 'Previous'],
              [['B'], 'Bookmark'],
              [['E'], 'Explanation'],
              [[`${modKey} K`], 'Commands'],
            ] as [string[], string][]
          ).map(([keys, label]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt>{label}</dt>
              <dd className="flex items-center gap-1">
                {keys.map((k, i) => (
                  <span key={k} className="flex items-center gap-1">
                    {i > 0 ? <span className="text-ink-faint">{keys[0] === '1' ? '–' : wager ? '' : 'or'}</span> : null}
                    <Kbd>{k}</Kbd>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  )
}
