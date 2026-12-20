import type { Deck } from '@/types/deck'
import type { Attempt, MasterySnapshot, SessionRecord, TopicMastery } from '@/types/progress'

export const DEFAULT_TARGET_ACCURACY = 0.8
export const DEFAULT_TARGET_PACE_SEC = 75
const TREND_DAYS = 7
const RECENT_DAYS = 12

/** Local calendar day as YYYY-MM-DD (matches `parseDay` in lib/format). */
export function dayKey(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function shiftDay(key: string, days: number) {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number]
  return dayKey(new Date(y, m - 1, d + days).getTime())
}

/** Consecutive study days ending today, or ending yesterday if nothing yet today. */
export function studyStreak(attempts: Attempt[], now: number) {
  const days = new Set(attempts.map((a) => dayKey(a.at)))
  const today = dayKey(now)
  const studiedToday = days.has(today)
  let cursor = studiedToday ? today : shiftDay(today, -1)
  let streak = 0
  while (days.has(cursor)) {
    streak++
    cursor = shiftDay(cursor, -1)
  }
  return { streak, studiedToday }
}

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
 * `allAttempts` spans every deck so the study streak is global.
 * Returns null when the deck has no answers yet.
 */
export function computeMastery(deck: Deck, allAttempts: Attempt[], now = Date.now()): MasterySnapshot | null {
  const topicIds = new Set(deck.topics.map((t) => t.id))
  const attempts = allAttempts.filter((a) => a.deckId === deck.id && topicIds.has(a.topicId))
  const { streak, studiedToday } = studyStreak(allAttempts, now)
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
    streakDays: streak,
    studiedToday,
    topics,
    untouchedTopicIds,
    recent,
  }
}
