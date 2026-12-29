import { ChevronDown, CircleCheck, CircleX, Stamp, TriangleAlert, Trophy } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { cn } from '@/lib/cn'
import { formatClock, typeset } from '@/lib/format'
import type { Question } from '@/types/deck'
import { useArena } from '../model/ArenaSessionProvider'
import { CHIPS, type QuestionResponse } from '../model/session'
import { awardNote, describeEvent } from '@/features/rewards/describe'

interface FeedbackPanelProps {
  question: Question
  response: QuestionResponse
  explanationOpen: boolean
  onToggleExplanation: () => void
}

/** Result, explanation and trap note shown once an answer is checked. */
export function FeedbackPanel({ question, response, explanationOpen, onToggleExplanation }: FeedbackPanelProps) {
  const { deck } = useStudy()
  const { award, ledger } = useArena()
  const moments = ledger.moments[question.id] ?? []
  const sealed = moments.some((e) => e.type === 'goal' || e.type === 'level' || e.type === 'quests')
  const panel = useRef<HTMLElement>(null)
  // Bring the verdict out from under the action bar, moving no further than needed.
  // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
  useEffect(() => {
    void panel.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])
  const stake = response.confidence ? CHIPS[response.confidence] : null
  const correct = response.selected === question.answerIndex
  const relatedTrap = deck.traps.find((t) => t.relatedQuestionId === question.id)
  const explanationId = `explanation-${question.id}`

  return (
    <motion.section
      ref={panel}
      aria-label="Answer feedback"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.25, 1, 0.5, 1] }}
      className="mt-6 scroll-mt-32 scroll-mb-40 border-t border-line pt-5 md:scroll-mb-24"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={cn('inline-flex items-center gap-2 text-[0.9375rem] font-semibold', correct ? 'text-success' : 'text-danger')}>
          {correct ? <CircleCheck className="size-5" aria-hidden /> : <CircleX className="size-5" aria-hidden />}
          {correct ? 'Correct' : `Not quite. The answer is option ${question.answerIndex + 1}.`}
        </span>
        {award && award.total > 0 ? (
          <span className="flex flex-wrap items-baseline gap-x-2 text-[0.9375rem]">
            <span className={cn('font-semibold tabular', award.kind === 'nemesis' ? 'text-gold-ink' : 'text-pigment')}>+{award.total} ink</span>
            <span className="font-serif text-ink-muted italic">{awardNote(award)}</span>
          </span>
        ) : null}
        <span className="ml-auto text-[0.8125rem] text-ink-muted tabular">{formatClock(response.elapsedMs)}</span>
      </div>
      {moments.length ? (
        <motion.ul initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.25 }} className="mt-3 space-y-1.5 rounded-lg border border-gold-line bg-gold-soft px-4 py-3 text-sm font-semibold text-gold-ink">
          {moments.map((e, i) => (
            <li key={i} className="flex items-start gap-2">
              <Trophy className="mt-0.5 size-4 shrink-0" aria-hidden />
              {describeEvent(e)}
            </li>
          ))}
          {sealed ? (
            <li className="flex items-start gap-2">
              <Stamp className="mt-0.5 size-4 shrink-0" aria-hidden />
              A seal is waiting for you when you finish
            </li>
          ) : null}
        </motion.ul>
      ) : null}
      {stake ? (
        <p className="mt-1 text-[0.8125rem] text-ink-muted">
          You said “{stake.label.toLowerCase()}”:{' '}
          <span className={cn('font-semibold tabular', correct ? 'text-success' : stake.wrong ? 'text-danger' : 'text-ink')}>{correct ? `+${stake.right}` : stake.wrong ? `−${-stake.wrong}` : '0'} chips</span>
        </p>
      ) : null}

      {question.explanation ? (
      <div className="mt-3">
        <button
          type="button"
          onClick={onToggleExplanation}
          aria-expanded={explanationOpen}
          aria-controls={explanationId}
          aria-keyshortcuts="E"
          className="group inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ink"
        >
          Explanation
          <ChevronDown className={cn('size-4 text-ink-faint transition-transform duration-200', explanationOpen && 'rotate-180')} aria-hidden />
        </button>
        <AnimatePresence initial={false}>
          {explanationOpen ? (
            <motion.div
              id={explanationId}
              key="explanation"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.25, 1, 0.5, 1] }}
              className="overflow-hidden"
            >
              <p className="max-w-[62ch] pt-2.5 font-serif text-[1.075rem] leading-[1.65] text-ink">{typeset(question.explanation)}</p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      ) : null}

      {question.trap ? (
        <aside aria-label="Trap note" className="mt-6 rounded-lg border border-caution-line bg-caution-soft px-4 py-3.5">
          <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-caution">
            <TriangleAlert className="size-4" aria-hidden />
            Trap: {question.trap.title}
          </p>
          <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-ink">{typeset(question.trap.note)}</p>
          {relatedTrap ? (
            <Link to={`/traps#${relatedTrap.id}`} className="mt-2 inline-flex text-[0.8125rem] font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              Revise this in the Trap Sheet
            </Link>
          ) : null}
        </aside>
      ) : null}
    </motion.section>
  )
}
