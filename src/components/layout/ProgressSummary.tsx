import { Link } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { StreakWeek } from '@/features/rewards/components/StreakWeek'
import { TallyMarks } from '@/features/rewards/components/TallyMarks'
import { streakOf } from '@/features/rewards/model/state'
import { useRewards } from '@/features/rewards/RewardsProvider'

/** Sidebar footer: today's tally and the week behind it. */
export function ProgressSummary() {
  const { deck } = useStudy()
  const { state, today } = useRewards()
  const { streak } = streakOf(state, Date.now())
  const goal = Math.min(state.goal, Math.max(deck.questions.length, 1))
  const answers = state.days[today]?.answers ?? 0
  return (
    <Link to="/today" aria-label="Progress today" className="block space-y-3 rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-line-strong">
      <p className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium">{answers >= goal ? 'Goal reached' : 'Today'}</span>
        <span className="text-ink-muted tabular">
          {answers} of {goal}
        </span>
      </p>
      <TallyMarks value={answers} goal={goal} height={20} className="gap-x-2.5 gap-y-1.5 text-pigment" />
      <div className="border-t border-line pt-3">
        <p className="mb-2 text-[13px] text-ink-muted">{streak ? `${streak}-day streak` : 'No streak yet'}</p>
        <StreakWeek compact />
      </div>
    </Link>
  )
}
