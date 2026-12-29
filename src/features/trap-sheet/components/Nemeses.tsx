import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { BASE_INK } from '@/features/rewards/model/ink'
import { buildMemory, NEMESIS_MISSES, workload } from '@/features/rewards/model/memory'

/** Questions missed again and again: a trap sheet that writes itself. */
export function Nemeses({ className }: { className?: string }) {
  const { deck, attempts, topicById } = useStudy()
  const { start } = useArena()
  const navigate = useNavigate()
  const { questions, memory } = useMemo(() => {
    const memory = buildMemory(deck, attempts)
    return { memory, questions: workload(deck, memory, Date.now()).nemeses }
  }, [deck, attempts])
  if (!questions.length) return null
  return (
    <section aria-labelledby="nemeses-heading" className={className}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="nemeses-heading" className="font-serif text-[1.5rem] leading-tight tracking-[-0.01em]">
            Questions that keep catching you
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Missed {NEMESIS_MISSES} times or more. Get one right on two different days to beat it, for {BASE_INK.nemesis} ink.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            start({ mode: 'slips', questionIds: questions.map((q) => q.id) })
            navigate('/arena')
          }}
        >
          Face {questions.length === 1 ? 'it' : `all ${questions.length}`}
        </Button>
      </div>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {questions.map((q) => {
          const topic = topicById(q.topicId)
          return (
            <li key={q.id} className="flex items-center gap-3 py-3 text-sm">
              {topic ? <TopicEmblem topic={topic} size={24} className={`accent-${topic.accent}`} /> : null}
              <span className="line-clamp-2 min-w-0 flex-1">{q.prompt}</span>
              <span className="shrink-0 text-[0.8125rem] text-ink-muted tabular">{memory.get(q.id)?.misses} misses</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
