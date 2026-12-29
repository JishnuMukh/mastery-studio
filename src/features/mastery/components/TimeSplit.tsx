import { useStudy } from '@/app/providers/StudyProvider'
import { formatMinutes, formatPercent } from '@/lib/format'
import type { TopicMastery } from '@/types/progress'
import { useChartTooltip } from './ChartTooltip'

/** Share of study time per topic as one segmented bar, labelled below. */
export function TimeSplit({ topics }: { topics: TopicMastery[] }) {
  const { topicById } = useStudy()
  const { ref, show, hide, node } = useChartTooltip()
  const total = Math.max(topics.reduce((s, t) => s + t.minutesSpent, 0), 1e-9)
  if (!total) return <p className="text-sm text-ink-muted">No study time recorded yet.</p>
  return (
    <div ref={ref} className="relative">
      <div className="flex h-3 gap-[2px]" role="img" aria-label={`Study time: ${topics.map((t) => `${topicById(t.topicId)?.name} ${formatMinutes(t.minutesSpent)}`).join(', ')}`}>
        {topics.map((t) => {
          const topic = topicById(t.topicId)
          return (
            <div
              key={t.topicId}
              className={`accent-${topic?.accent} h-full bg-accent first:rounded-l-[4px] last:rounded-r-[4px]`}
              style={{ width: `${(t.minutesSpent / total) * 100}%` }}
              onMouseEnter={(e) => show(e.currentTarget, `${topic?.name}: ${formatMinutes(t.minutesSpent)} (${formatPercent(t.minutesSpent / total)})`)}
              onMouseLeave={hide}
            />
          )
        })}
      </div>
      <ul className="mt-4 divide-y divide-line">
        {topics.map((t) => {
          const topic = topicById(t.topicId)
          return (
            <li key={t.topicId} className={`accent-${topic?.accent} flex items-center gap-2.5 py-2 text-[0.8125rem]`}>
              <span className="size-2.5 shrink-0 rounded-[3px] bg-accent" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-ink-muted">{topic?.name}</span>
              <span className="font-medium whitespace-nowrap text-ink tabular">{formatMinutes(t.minutesSpent)}</span>
              <span className="w-10 text-right text-xs text-ink-faint tabular">{formatPercent(t.minutesSpent / total)}</span>
            </li>
          )
        })}
      </ul>
      {node}
    </div>
  )
}
