import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { formatPercent, formatShortDate, formatMinutes } from '@/lib/format'
import type { SessionRecord } from '@/types/progress'
import { useChartTooltip } from './ChartTooltip'

const H = 132

/** Accuracy per recent study day as columns with a target line; toggles to a table. */
export function RecentSessions({ sessions, target }: { sessions: SessionRecord[]; target: number }) {
  const { ref, show, hide, node } = useChartTooltip()
  const [asTable, setAsTable] = useState(false)
  if (!sessions.length) return <p className="text-sm text-ink-muted">No sessions recorded yet.</p>
  const first = sessions[0]!.accuracy
  const last = sessions.at(-1)!.accuracy

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <p className="text-[0.8125rem] text-ink-muted">
          Accuracy moved from <span className="font-medium text-ink tabular">{formatPercent(first)}</span> to{' '}
          <span className="font-medium text-ink tabular">{formatPercent(last)}</span> over {sessions.length} sessions.
        </p>
        <Button size="sm" variant="ghost" onClick={() => setAsTable((v) => !v)} aria-pressed={asTable}>
          {asTable ? 'Show chart' : 'Show table'}
        </Button>
      </div>
      {asTable ? (
        <table className="mt-4 w-full text-[0.8125rem]">
          <thead className="border-b border-line text-left text-xs text-ink-muted">
            <tr>
              <th className="py-2 font-medium">Date</th>
              <th className="py-2 text-right font-medium">Answered</th>
              <th className="py-2 text-right font-medium">Accuracy</th>
              <th className="py-2 text-right font-medium">Minutes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line tabular">
            {sessions.map((s) => (
              <tr key={s.date}>
                <td className="py-1.5">{formatShortDate(s.date)}</td>
                <td className="py-1.5 text-right">{s.answered}</td>
                <td className="py-1.5 text-right">{formatPercent(s.accuracy)}</td>
                <td className="py-1.5 text-right">{formatMinutes(s.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div ref={ref} className="relative mt-5">
          <div className="relative flex items-end gap-1.5 border-b border-line-strong sm:gap-2.5" style={{ height: H }}>
            <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink-faint" style={{ bottom: target * H }} aria-hidden>
              <span className="absolute -top-4 right-0 text-[0.625rem] text-ink-faint">target {formatPercent(target)}</span>
            </div>
            {sessions.map((s) => (
              <button
                key={s.date}
                type="button"
                className="group flex h-full flex-1 items-end focus-visible:outline-offset-1"
                aria-label={`${formatShortDate(s.date)}: ${formatPercent(s.accuracy)} accuracy over ${s.answered} questions`}
                onMouseEnter={(e) => show(e.currentTarget.firstElementChild ?? e.currentTarget, <Tip s={s} />)}
                onFocus={(e) => show(e.currentTarget.firstElementChild ?? e.currentTarget, <Tip s={s} />)}
                onMouseLeave={hide}
                onBlur={hide}
              >
                <span
                  className="block w-full rounded-t-[4px] bg-ink-muted transition-colors group-hover:bg-ink"
                  style={{ height: `${s.accuracy * 100}%` }}
                />
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[0.6875rem] text-ink-faint tabular">
            <span>{formatShortDate(sessions[0]!.date)}</span>
            <span>{formatShortDate(sessions.at(-1)!.date)}</span>
          </div>
          {node}
        </div>
      )}
    </div>
  )
}

function Tip({ s }: { s: SessionRecord }) {
  return (
    <span className="grid gap-0.5">
      <span className="font-medium">{formatShortDate(s.date)}</span>
      <span className="text-ink-muted tabular">
        {formatPercent(s.accuracy)} of {s.answered} questions, {formatMinutes(s.minutes)}
      </span>
    </span>
  )
}
