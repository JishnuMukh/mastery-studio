import { Code2, PenLine } from 'lucide-react'
import { useStudy } from '@/app/providers/StudyProvider'
import { DifficultyMark } from '@/components/shared/DifficultyMark'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { cn } from '@/lib/cn'
import type { Challenge } from '@/types/deck'
import { ChallengeStatusIcon } from './ChallengeStatusIcon'

interface ChallengeListProps {
  challenges: Challenge[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function ChallengeList({ challenges, selectedId, onSelect }: ChallengeListProps) {
  const { topicById, challengeProgress } = useStudy()
  return (
    <ul className="divide-y divide-line" aria-label="Challenges">
      {challenges.map((c) => {
        const topic = topicById(c.topicId)
        const status = challengeProgress(c.id).status
        const selected = c.id === selectedId
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              aria-current={selected ? 'true' : undefined}
              className={cn('relative flex w-full gap-3 px-4 py-3.5 text-left transition-colors', selected ? 'bg-surface' : 'hover:bg-recessed/70')}
            >
              {selected ? <span className="absolute inset-y-0 left-0 w-[3px] bg-ink" aria-hidden /> : null}
              <ChallengeStatusIcon status={status} className="mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm leading-snug font-medium text-ink">{c.title}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                  {topic ? (
                    <span className="inline-flex items-center gap-1.5">
                      <TopicEmblem topic={topic} size={14} plate={false} />
                      {topic.shortName}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1">
                    {c.kind === 'code' ? <Code2 className="size-3.5" aria-hidden /> : <PenLine className="size-3.5" aria-hidden />}
                    {c.kind === 'code' ? 'Code' : 'Written'}
                  </span>
                  <DifficultyMark difficulty={c.difficulty} showLabel={false} />
                  <span className="tabular">{c.estimatedMinutes} min</span>
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
