import { dayKey } from '@/lib/day'
import type { Deck } from '@/types/deck'
import type { Attempt, MasterySnapshot, SessionRecord, TopicMastery } from '@/types/progress'

export const DEFAULT_TARGET_ACCURACY = 0.8
export const DEFAULT_TARGET_PACE_SEC = 75
const TREND_DAYS = 7
const RECENT_DAYS = 12

const accuracyOf = (list: Attempt[]) => (list.length ? list.filter((a) => a.correct).length / list.length : 0)

function groupByDay(list: Attempt[]) {
  const map = new Map<string, Attempt[]>()
  for (const a of list) {
    const k = dayKey(a.at)
    const bucket = map.get(k)
    if (bucket) bucket.push(a)
    else map.set(k, [a])
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
}

/**
 * Mastery for one deck, computed from stored answers.
 * Returns null when the deck has no answers yet.
 */
export function computeMastery(deck: Deck, allAttempts: Attempt[]): MasterySnapshot | null {
  const topicIds = new Set(deck.topics.map((t) => t.id))
  const attempts = allAttempts.filter((a) => a.deckId === deck.id && topicIds.has(a.topicId))
  if (attempts.length === 0) return null

  const topics: TopicMastery[] = []
  const untouchedTopicIds: string[] = []
  for (const topic of deck.topics) {
    const list = attempts.filter((a) => a.topicId === topic.id)
    if (!list.length) {
      untouchedTopicIds.push(topic.id)
      continue
    }
    const totalMs = list.reduce((s, a) => s + a.elapsedMs, 0)
    topics.push({
      topicId: topic.id,
      accuracy: accuracyOf(list),
      answered: list.length,
      minutesSpent: totalMs / 60000,
      avgPaceSec: Math.round(totalMs / list.length / 1000),
      trend: groupByDay(list)
        .slice(-TREND_DAYS)
        .map(([, day]) => accuracyOf(day)),
    })
  }

  const recent: SessionRecord[] = groupByDay(attempts)
    .slice(-RECENT_DAYS)
    .map(([date, day]) => ({
      date,
      answered: day.length,
      accuracy: accuracyOf(day),
      minutes: day.reduce((s, a) => s + a.elapsedMs, 0) / 60000,
    }))

  return {
    deckId: deck.id,
    overall: accuracyOf(attempts),
    answered: attempts.length,
    targetAccuracy: deck.targetAccuracy ?? DEFAULT_TARGET_ACCURACY,
    targetPaceSec: deck.targetPaceSec ?? DEFAULT_TARGET_PACE_SEC,
    topics,
    untouchedTopicIds,
    recent,
  }
}
