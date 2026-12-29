import { ChevronRight } from 'lucide-react'
import { useStudy } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { cn } from '@/lib/cn'
import { formatMinutes, formatPercent } from '@/lib/format'
import type { MasterySnapshot } from '@/types/progress'
import { Sparkline } from './Sparkline'

/** Per-topic accuracy, volume, time and pace. Each row opens that topic in the arena. */
export function TopicTable({ snapshot, onPick }: { snapshot: MasterySnapshot; onPick: (topicId: string) => void }) {
  const { topicById } = useStudy()
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <table className="w-full text-sm">
        <caption className="sr-only">Mastery by topic. Select a topic to practise it.</caption>
        <thead className="hidden border-b border-line text-left text-xs text-ink-muted md:table-header-group">
          <tr>
            <th scope="col" className="py-2.5 pl-4 font-medium">Topic</th>
            <th scope="col" className="py-2.5 font-medium">Accuracy</th>
            <th scope="col" className="py-2.5 text-right font-medium">Answered</th>
            <th scope="col" className="py-2.5 pl-4 text-right font-medium whitespace-nowrap">Time spent</th>
            <th scope="col" className="py-2.5 pl-4 text-right font-medium whitespace-nowrap">Avg pace</th>
            <th scope="col" className="py-2.5 pl-6 font-medium">Trend</th>
            <th scope="col" className="w-10"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {snapshot.topics.map((t) => {
            const topic = topicById(t.topicId)
            if (!topic) return null
            const slow = t.avgPaceSec > snapshot.targetPaceSec
            const below = t.accuracy < snapshot.targetAccuracy
            return (
              <tr key={t.topicId} className={cn(`accent-${topic.accent}`, 'group relative grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 px-4 py-3.5 transition-colors hover:bg-recessed/60 md:table-row md:p-0')}>
                <th scope="row" className="text-left font-normal md:py-3 md:pl-4">
                  <button type="button" onClick={() => onPick(t.topicId)} className="flex items-center gap-3 text-left after:absolute after:inset-0 after:content-['']">
                    <TopicEmblem topic={topic} size={32} />
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">{topic.name}</span>
                      {topic.discipline ? <span className="block text-xs text-ink-muted">{topic.discipline}</span> : null}
                    </span>
                  </button>
                </th>
                <td className="col-span-2 row-start-2 md:py-3 md:pr-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-1.5 w-full min-w-24 rounded-full bg-recessed-strong md:w-36" aria-hidden>
                      <div className="h-full rounded-full bg-accent" style={{ width: `${t.accuracy * 100}%` }} />
                      <div className="absolute -top-1 h-3.5 w-px bg-ink-muted" style={{ left: `${snapshot.targetAccuracy * 100}%` }} />
                    </div>
                    <span className="w-10 font-mono text-[0.8125rem] font-medium tabular">{formatPercent(t.accuracy)}</span>
                    {below ? <span className="sr-only">below target</span> : null}
                  </div>
                </td>
                <td className="hidden text-right font-mono text-[0.8125rem] text-ink-muted tabular md:table-cell md:py-3">{t.answered}</td>
                <td className="hidden text-right text-[0.8125rem] whitespace-nowrap text-ink-muted tabular md:table-cell md:py-3">{formatMinutes(t.minutesSpent)}</td>
                <td className="hidden text-right md:table-cell md:py-3">
                  <span className={cn('font-mono text-[0.8125rem] whitespace-nowrap tabular', slow ? 'text-caution' : 'text-ink-muted')}>{t.avgPaceSec} s</span>
                  {slow ? <span className="sr-only">, slower than the {snapshot.targetPaceSec} second target</span> : null}
                </td>
                <td className="row-start-1 self-center md:table-cell md:py-3 md:pl-6">
                  <Sparkline values={t.trend} label={`Recent accuracy trend from ${formatPercent(t.trend[0] ?? 0)} to ${formatPercent(t.trend.at(-1) ?? 0)}`} />
                </td>
                <td className="hidden pr-3 text-ink-faint md:table-cell md:py-3">
                  <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
