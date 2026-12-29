import { Bookmark, Check, CircleCheck, CircleX, CornerDownRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { SeverityMark } from '@/components/shared/SeverityMark'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { cn } from '@/lib/cn'
import { typeset } from '@/lib/format'
import type { Trap } from '@/types/deck'

export function TrapEntry({ trap, compact, highlighted }: { trap: Trap; compact: boolean; highlighted: boolean }) {
  const { deck, state, topicById, toggleTrapReviewed, toggleTrapBookmark } = useStudy()
  const { focusQuestion } = useArena()
  const { record } = useRewards()
  const navigate = useNavigate()
  const topic = topicById(trap.topicId)
  const reviewed = state.reviewedTraps.includes(trap.id)
  const saved = state.bookmarkedTraps.includes(trap.id)
  const related = trap.relatedQuestionId ? deck.questions.find((q) => q.id === trap.relatedQuestionId) : undefined
  const headingId = `${trap.id}-title`

  return (
    <motion.li
      id={trap.id}
      layout="position"
      transition={{ duration: 0.2 }}
      className={cn('scroll-mt-40 py-7', topic && `accent-${topic.accent}`, highlighted && 'relative before:absolute before:inset-y-3 before:-left-4 before:w-[3px] before:rounded-full before:bg-caution')}
    >
      <article aria-labelledby={headingId}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SeverityMark severity={trap.severity} />
          {topic ? (
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
              <TopicEmblem topic={topic} size={14} plate={false} />
              <span className="wrap-anywhere">{topic.name}</span>
            </span>
          ) : null}
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-pressed={saved}
              aria-label={saved ? 'Remove bookmark' : 'Bookmark this trap'}
              onClick={() => toggleTrapBookmark(trap.id)}
              className={cn(saved && 'text-ink')}
            >
              <Bookmark className={cn(saved && 'fill-current')} aria-hidden />
            </Button>
            <Button
              size="sm"
              aria-pressed={reviewed}
              onClick={() => {
                if (!reviewed) record({ type: 'trap', key: `trap:${deck.id}:${trap.id}` }, topic)
                toggleTrapReviewed(trap.id)
              }}
              className={cn(reviewed && 'border-success-line bg-success-soft text-success hover:border-success-line hover:bg-success-soft')}
            >
              <Check aria-hidden />
              {reviewed ? 'Reviewed' : 'Mark reviewed'}
            </Button>
          </div>
        </div>

        <h2 id={headingId} className={cn('mt-3 font-serif text-[1.4rem] leading-tight tracking-[-0.01em]', reviewed && 'text-ink-muted')} style={{ fontVariationSettings: '"opsz" 36' }}>
          {trap.title}
        </h2>

        <div className="mt-4 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
          <div className="bg-surface px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-danger">
              <CircleX className="size-3.5" aria-hidden />
              Common misconception
            </p>
            <p className="mt-1.5 text-[0.9375rem] leading-snug text-ink-muted">{typeset(trap.misconception)}</p>
          </div>
          <div className="bg-surface px-4 py-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <CircleCheck className="size-3.5" aria-hidden />
              Correct interpretation
            </p>
            <p className="mt-1.5 text-[0.9375rem] leading-snug font-medium text-ink">{typeset(trap.correction)}</p>
          </div>
        </div>

        {compact ? null : (
          <>
            {trap.explanation ? <p className="mt-4 max-w-[68ch] font-serif text-[1.04rem] leading-[1.65] text-ink">{typeset(trap.explanation)}</p> : null}
            {related ? (
              <button
                type="button"
                onClick={() => {
                  focusQuestion(related.id)
                  navigate(`/arena?topic=${related.topicId}`)
                }}
                className="group mt-4 flex max-w-full items-center gap-2 text-left text-[0.8125rem] text-ink-muted hover:text-ink"
              >
                <CornerDownRight className="size-4 shrink-0 text-ink-faint" aria-hidden />
                <span className="shrink-0 font-medium text-ink">Practise the related question</span>
                <span className="truncate underline decoration-line-strong underline-offset-4 group-hover:decoration-ink">{related.prompt}</span>
              </button>
            ) : null}
          </>
        )}
      </article>
    </motion.li>
  )
}
