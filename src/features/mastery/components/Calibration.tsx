import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { Button } from '@/components/ui/Button'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { CHIPS } from '@/features/arena/model/session'
import { formatPercent } from '@/lib/format'
import type { Confidence } from '@/types/progress'

/** Break-even accuracy for each stake: above it, the claim was worth making. */
const FAIR: Record<Confidence, number> = { 1: 0, 2: 2 / 3, 3: 0.8 }
const ENOUGH = 5

export function Calibration() {
  const { deck, attempts } = useStudy()
  const { start } = useArena()
  const navigate = useNavigate()
  const rows = useMemo(
    () =>
      ([3, 2, 1] as Confidence[]).map((c) => {
        const list = attempts.filter((a) => a.deckId === deck.id && a.confidence === c)
        return { c, n: list.length, rate: list.length ? list.filter((a) => a.correct).length / list.length : 0 }
      }),
    [attempts, deck.id],
  )
  if (!rows.some((r) => r.n)) {
    return (
      <div className="text-sm text-ink-muted">
        <p>Play a Wager round to see whether “certain” really means certain.</p>
        <Button
          className="mt-4"
          disabled={!deck.questions.length}
          onClick={() => {
            start({ mode: 'wager' })
            navigate('/arena')
          }}
        >
          Play Wager
        </Button>
      </div>
    )
  }
  const sure = rows[0]!
  const reading =
    sure.n < ENOUGH ? `Say “certain” ${ENOUGH - sure.n} more ${ENOUGH - sure.n === 1 ? 'time' : 'times'} for a reading.` : sure.rate < FAIR[3] ? 'You are overconfident. “Certain” is costing you chips.' : 'When you say certain, you mean it.'
  return (
    <div>
      <dl className="space-y-4">
        {rows.map(({ c, n, rate }) => (
          <div key={c}>
            <div className="flex items-baseline justify-between text-sm">
              <dt className="font-medium">{CHIPS[c].label}</dt>
              <dd className="text-ink-muted tabular">{n ? `${formatPercent(rate)} right of ${n}` : 'Not used yet'}</dd>
            </div>
            <div className="relative mt-1.5 h-2.5 rounded-full bg-recessed-strong" aria-hidden>
              <div className="h-full rounded-full bg-pigment" style={{ width: `${rate * 100}%` }} />
              {FAIR[c] ? <div className="absolute -top-1 h-4.5 w-0.5 bg-ink" style={{ left: `${FAIR[c] * 100}%` }} title={`Worth it above ${formatPercent(FAIR[c])}`} /> : null}
            </div>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm font-medium">{reading}</p>
      <p className="mt-1 text-[0.8125rem] text-ink-muted">The marks show how often you need to be right for each claim to pay.</p>
    </div>
  )
}
