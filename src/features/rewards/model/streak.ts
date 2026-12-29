import { daysBetween, shiftDay } from '@/lib/day'

/** Different questions needed for a day to count. Kept low on purpose: showing up is the habit. */
export const STREAK_MIN = 5
export const MAX_REST_DAYS = 2
export const REST_DAY_EVERY = 7

export interface StreakInput {
  /** Days that counted as study days. */
  studied: ReadonlySet<string>
  /** Missed days covered by a rest day. */
  rested: ReadonlySet<string>
}

/** Study days in the current chain. Rest days hold it together without adding to it. */
export function currentStreak({ studied, rested }: StreakInput, today: string) {
  const studiedToday = studied.has(today)
  let cursor = studiedToday ? today : shiftDay(today, -1)
  let streak = 0
  while (studied.has(cursor) || rested.has(cursor)) {
    if (studied.has(cursor)) streak++
    cursor = shiftDay(cursor, -1)
  }
  return { streak, studiedToday }
}

export function bestStreak({ studied, rested }: StreakInput) {
  const days = [...new Set([...studied, ...rested])].sort()
  let best = 0
  let run = 0
  let prev = ''
  for (const d of days) {
    if (prev && daysBetween(prev, d) !== 1) run = 0
    if (studied.has(d)) run++
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** Rest days to spend so the chain survives until yesterday, or null when the gap is too long. */
export function restDaysNeeded({ studied, rested }: StreakInput, today: string, available: number): string[] {
  const past = [...studied, ...rested].filter((d) => d < today).sort()
  const last = past.at(-1)
  if (!last) return []
  const gap = daysBetween(last, today) - 1
  if (gap <= 0 || gap > available) return []
  return Array.from({ length: gap }, (_, i) => shiftDay(last, i + 1))
}

export function studiedInLast(studied: ReadonlySet<string>, today: string, days: number) {
  let n = 0
  for (let i = 0; i < days; i++) if (studied.has(shiftDay(today, -i))) n++
  return n
}
