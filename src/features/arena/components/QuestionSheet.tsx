import { AnimatePresence, motion } from 'motion/react'
import { useStudy } from '@/app/providers/StudyProvider'
import { ContextBlock } from '@/components/shared/ContextBlock'
import { DifficultyMark } from '@/components/shared/DifficultyMark'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { pad2, typeset } from '@/lib/format'
import { useArena } from '../model/ArenaSessionProvider'
import { AnswerOptions } from './AnswerOptions'
import { ArenaActions } from './ArenaActions'
import { FeedbackPanel } from './FeedbackPanel'

/** The exam paper: topic, numbered prompt, context, options and feedback. */
export function QuestionSheet() {
  const { topicById, state } = useStudy()
  const { session, current, response, select, strike, toggleExplanation } = useArena()
  if (!current) return null
  const topic = topicById(current.topicId)
  const promptId = `prompt-${current.id}`
  const number = session.index + 1

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.article
        key={current.id}
        aria-labelledby={promptId}
        className={topic ? `accent-${topic.accent}` : undefined}
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0, transition: { duration: 0.24, ease: [0.25, 1, 0.5, 1] } }}
        exit={{ opacity: 0, x: -8, transition: { duration: 0.1 } }}
      >
        {topic ? (
          <header className="flex items-center gap-3">
            <TopicEmblem topic={topic} size={40} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-accent-ink">{topic.name}</p>
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                {topic.discipline ? <span>{topic.discipline}</span> : null}
                <DifficultyMark difficulty={current.difficulty} />
              </div>
            </div>
          </header>
        ) : null}

        <div className="mt-7 grid grid-cols-1 gap-y-2 sm:mt-9 sm:grid-cols-[4.25rem_1fr] sm:gap-x-2">
          <span className="font-serif text-[1.05rem] leading-none text-ink-faint italic tabular sm:pt-1 sm:text-[2.75rem] sm:not-italic sm:text-accent/70" aria-hidden>
            <span className="sm:hidden">Question </span>
            {pad2(number)}
          </span>
          <div className="min-w-0">
            <h2 id={promptId} className="font-serif text-[1.55rem] leading-[1.28] font-normal tracking-[-0.008em] text-pretty text-ink sm:text-[1.9rem]" style={{ fontVariationSettings: '"opsz" 48' }}>
              <span className="sr-only">Question {number}: </span>
              {typeset(current.prompt)}
            </h2>
            {current.context ? (
              <div className="mt-5">
                <ContextBlock block={current.context} />
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-7 sm:mt-8 sm:pl-[4.75rem]">
          <AnswerOptions question={current} response={response} onSelect={select} onStrike={strike} labelledBy={promptId} />
          {state.mode === 'exam' && response.selected !== null ? (
            <p className="mt-3 text-[13px] text-ink-muted">Answer recorded. You will see results when you finish the exam.</p>
          ) : null}
          {response.checked ? (
            <FeedbackPanel question={current} response={response} explanationOpen={session.explanationOpen} onToggleExplanation={() => toggleExplanation()} />
          ) : null}
        </div>
        {/* Outside the options wrapper so it can stay pinned while a long question scrolls. */}
        <ArenaActions className="sm:ml-[4.75rem]" />
      </motion.article>
    </AnimatePresence>
  )
}
