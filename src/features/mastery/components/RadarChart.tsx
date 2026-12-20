import { useStudy } from '@/app/providers/StudyProvider'
import { formatPercent } from '@/lib/format'
import type { TopicMastery } from '@/types/progress'
import { useChartTooltip } from './ChartTooltip'

const SIZE = 320
const C = SIZE / 2
const R = 104

const point = (i: number, n: number, v: number) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
  return [C + Math.cos(a) * R * v, C + Math.sin(a) * R * v] as const
}

/** One-series radar of topic accuracy against the target ring. Needs 3+ topics. */
export function RadarChart({ topics, target, onPick }: { topics: TopicMastery[]; target: number; onPick: (topicId: string) => void }) {
  const { topicById } = useStudy()
  const { ref, show, hide, node } = useChartTooltip()
  const n = topics.length
  const poly = (v: (i: number) => number) => topics.map((_, i) => point(i, n, v(i)).join(',')).join(' ')

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[22rem] px-6 sm:px-0">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-auto w-full overflow-visible" role="img" aria-label={`Accuracy by topic: ${topics.map((t) => `${topicById(t.topicId)?.name} ${formatPercent(t.accuracy)}`).join(', ')}. Target ${formatPercent(target)}.`}>
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <polygon key={r} points={poly(() => r)} fill="none" stroke="var(--line)" strokeWidth={1} />
        ))}
        {topics.map((_, i) => {
          const [x, y] = point(i, n, 1)
          return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke="var(--line)" strokeWidth={1} />
        })}
        <polygon points={poly(() => target)} fill="none" stroke="var(--ink-faint)" strokeWidth={1.25} strokeDasharray="4 4" />
        <polygon points={poly((i) => topics[i]!.accuracy)} fill="color-mix(in oklch, var(--ink) 7%, transparent)" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
        {topics.map((t, i) => {
          const topic = topicById(t.topicId)
          const [x, y] = point(i, n, t.accuracy)
          const [lx, ly] = point(i, n, 1.2)
          const anchor = Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end'
          return (
            <g key={t.topicId} className={topic ? `accent-${topic.accent}` : undefined}>
              <circle
                cx={x}
                cy={y}
                r={11}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={(e) => show(e.currentTarget, <><span className="font-medium">{topic?.name}</span> {formatPercent(t.accuracy)} accuracy. Click to practise.</>)}
                onMouseLeave={hide}
                onClick={() => onPick(t.topicId)}
              />
              <circle cx={x} cy={y} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} pointerEvents="none" />
              <text x={lx} y={ly - 6} textAnchor={anchor} className="fill-ink text-[12px] font-medium">
                {topic?.shortName}
              </text>
              <text x={lx} y={ly + 9} textAnchor={anchor} className="fill-ink-muted font-mono text-[11px]">
                {formatPercent(t.accuracy)}
              </text>
            </g>
          )
        })}
        <text x={C + 4} y={C - R * target - 4} className="fill-ink-faint text-[10px]">
          target
        </text>
      </svg>
      {node}
    </div>
  )
}
