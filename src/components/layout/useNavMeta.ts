import { useStudy } from '@/app/providers/StudyProvider'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { useMastery } from '@/features/mastery/model/useMastery'
import { formatPercent } from '@/lib/format'

/** Small live counts shown beside each navigation entry. */
export function useNavMeta(): Record<string, string | undefined> {
  const { deck, state, challengeProgress } = useStudy()
  const { session } = useArena()
  const open = deck.challenges.filter((c) => {
    const s = challengeProgress(c.id).status
    return s !== 'solid'
  }).length
  const toReview = deck.traps.filter((t) => !state.reviewedTraps.includes(t.id)).length
  const mastery = useMastery()
  const total = session.questionIds.length
  return {
    '/arena': total ? (session.completedAt ? 'Done' : `${session.index + 1}/${total}`) : undefined,
    '/challenges': deck.challenges.length ? `${open} open` : undefined,
    '/mastery': mastery ? formatPercent(mastery.overall) : undefined,
    '/traps': deck.traps.length ? (toReview ? `${toReview} to review` : 'All reviewed') : undefined,
  }
}
