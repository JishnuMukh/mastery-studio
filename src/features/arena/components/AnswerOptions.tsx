import { Check, Strikethrough, Undo2, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'
import { typeset } from '@/lib/format'
import type { OptionIndex, Question } from '@/types/deck'
import type { QuestionResponse } from '../model/session'

type OptionState = 'idle' | 'selected' | 'correct' | 'incorrect' | 'muted' | 'missed'

function stateFor(i: number, q: Question, r: QuestionResponse): OptionState {
  if (!r.checked) return r.selected === i ? 'selected' : 'idle'
  if (i === q.answerIndex) return r.selected === i ? 'correct' : 'missed'
  if (r.selected === i) return 'incorrect'
  return 'muted'
}

const rowTone: Record<OptionState, string> = {
  idle: 'border-line bg-surface hover:border-line-strong hover:bg-surface-raised',
  selected: 'border-ink bg-surface-raised shadow-[0_0_0_1px_var(--ink)]',
  correct: 'border-success-line bg-surface shadow-[0_0_0_1px_var(--success-line)]',
  missed: 'border-success-line border-dashed bg-surface',
  incorrect: 'border-danger-line bg-danger-soft shadow-[0_0_0_1px_var(--danger-line)]',
  muted: 'border-line bg-surface opacity-55',
}

const capTone: Record<OptionState, string> = {
  idle: 'border-line-strong text-ink-muted group-hover:border-ink-faint group-hover:text-ink',
  selected: 'border-ink bg-ink text-canvas',
  correct: 'border-success bg-success text-white dark:text-canvas',
  missed: 'border-success-line text-success',
  incorrect: 'border-danger bg-danger text-white dark:text-canvas',
  muted: 'border-line text-ink-faint',
}

interface AnswerOptionsProps {
  question: Question
  response: QuestionResponse
  onSelect: (i: OptionIndex) => void
  /** Cross an option out (or bring it back) while thinking. */
  onStrike: (i: OptionIndex) => void
  labelledBy: string
}

/** Answer rows (2–6) with radio semantics; Up/Down move focus, number keys choose globally. */
export function AnswerOptions({ question, response, onSelect, onStrike, labelledBy }: AnswerOptionsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const locked = response.checked
  const focusIndex = response.selected ?? 0

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const current = refs.current.findIndex((el) => el === document.activeElement)
    const n = question.options.length
    const next = (Math.max(current, 0) + (e.key === 'ArrowDown' ? 1 : n - 1)) % n
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} aria-readonly={locked || undefined} onKeyDown={onKeyDown} className="grid gap-2.5">
      {question.options.map((text, i) => {
        const state = stateFor(i, question, response)
        const selected = response.selected === i
        const struck = !locked && (response.struck?.includes(i) ?? false)
        return (
          <div key={`${question.id}-${i}`} className="group/row relative">
          <motion.button
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            data-answer-option
            aria-checked={selected}
            aria-keyshortcuts={String(i + 1)}
            aria-description={struck ? 'Crossed out' : undefined}
            tabIndex={i === focusIndex ? 0 : -1}
            onClick={() => !locked && onSelect(i as OptionIndex)}
            whileTap={locked ? undefined : { scale: 0.992 }}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.03 * i, duration: 0.2 } }}
            className={cn(
              'group relative isolate flex min-h-14 scroll-mt-32 scroll-mb-36 md:scroll-mb-24 w-full items-center gap-3.5 overflow-hidden rounded-[10px] border px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow,opacity] duration-150 sm:px-4',
              rowTone[state],
              locked ? 'cursor-default' : 'pr-14 sm:pr-14',
              struck && 'border-dashed bg-transparent',
            )}
          >
            {state === 'correct' ? <span className="ink-bloom absolute inset-0 -z-10 bg-success-soft" aria-hidden /> : null}
            <motion.span
              key={state}
              initial={state === 'selected' || state === 'correct' || state === 'incorrect' ? { scale: 0.7 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 600, damping: 24 }}
              className={cn('grid size-7 shrink-0 place-items-center rounded-md border font-mono text-[0.8125rem] font-semibold transition-colors', capTone[state])}
              aria-hidden
            >
              {state === 'correct' || state === 'missed' ? <Check className="size-4" /> : state === 'incorrect' ? <X className="size-4" /> : i + 1}
            </motion.span>
            <span className={cn('min-w-0 flex-1 text-[0.9375rem] leading-snug text-ink sm:text-base', struck && 'text-ink-muted line-through decoration-ink-faint')}>{typeset(text)}</span>
            {state === 'missed' ? <span className="shrink-0 text-xs font-medium text-success">Correct answer</span> : null}
            {state === 'incorrect' ? <span className="shrink-0 text-xs font-medium text-danger">Your answer</span> : null}
          </motion.button>
          {locked ? null : (
            <button
              type="button"
              tabIndex={-1}
              aria-label={struck ? `Bring back option ${i + 1}` : `Cross out option ${i + 1}`}
              aria-keyshortcuts={`Shift+${i + 1}`}
              title={struck ? `Bring back (Shift ${i + 1})` : `Cross out (Shift ${i + 1})`}
              onClick={() => onStrike(i)}
              className="absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-md text-ink-faint transition-[opacity,color] group-hover/row:opacity-100 hover:text-ink focus-visible:opacity-100 pointer-fine:opacity-0"
            >
              {struck ? <Undo2 className="size-4" aria-hidden /> : <Strikethrough className="size-4" aria-hidden />}
            </button>
          )}
          </div>
        )
      })}
    </div>
  )
}
