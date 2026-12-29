import { dayKey, daysBetween, seededRandom, shiftDay, shuffle } from '@/lib/day'
import type { Deck, Difficulty, Question, TopicFilter } from '@/types/deck'
import type { Attempt } from '@/types/progress'

/**
 * Spaced repetition worked out from stored answers alone: no extra state to
 * keep in sync, and it works on answers recorded before this feature existed.
 *
 * A correct answer moves a question up one step only when it was due, so
 * repeating it ten times tonight does not count as remembering it. A wrong
 * answer sends it back to the start.
 */
export const INTERVALS = [0, 1, 3, 7, 16, 35, 80] as const
/** Misses after which a question is called a nemesis. */
export const NEMESIS_MISSES = 3

export interface Memory {
  questionId: string
  seen: number
  misses: number
  /** 0 = last answer was wrong; higher = longer interval. */
  step: number
  lastCorrect: boolean
  lastAt: number
  lastDay: string
  dueDay: string
  /** Day of the latest right answer. */
  rightDay: string | null
  /** Missed at least three times and not yet remembered twice since. */
  nemesis: boolean
}

export type MemoryState = 'new' | 'slipped' | 'learning' | 'solid'

export const stateOf = (m: Memory | undefined): MemoryState => (!m ? 'new' : !m.lastCorrect ? 'slipped' : m.step >= 3 ? 'solid' : 'learning')

/** Next review day, pulled forward so everything comes round once more before the exam. */
function dueAfter(day: string, step: number, examDate?: string) {
  const due = shiftDay(day, INTERVALS[Math.min(step, INTERVALS.length - 1)]!)
  if (!examDate) return due
  const last = shiftDay(examDate.slice(0, 10), -1)
  return due > last && last > day ? last : due
}

export function advance(prev: Memory | undefined, a: Pick<Attempt, 'questionId' | 'correct' | 'at'>, examDate?: string): Memory {
  const day = dayKey(a.at)
  const misses = (prev?.misses ?? 0) + (a.correct ? 0 : 1)
  let step: number
  let dueDay: string
  if (!a.correct) {
    step = 0
    dueDay = day
  } else if (!prev || !prev.lastCorrect) {
    step = 1
    dueDay = dueAfter(day, 1, examDate)
  } else if (day >= prev.dueDay) {
    step = Math.min(prev.step + 1, INTERVALS.length - 1)
    dueDay = dueAfter(day, step, examDate)
  } else {
    // Right again, but too soon to prove anything.
    step = prev.step
    dueDay = prev.dueDay
  }
  return { questionId: a.questionId, seen: (prev?.seen ?? 0) + 1, misses, step, lastCorrect: a.correct, lastAt: a.at, lastDay: day, dueDay, nemesis: misses >= NEMESIS_MISSES && step < 2, rightDay: a.correct ? day : (prev?.rightDay ?? null) }
}

/** Memory for every answered question in one deck. */
export function buildMemory(deck: Pick<Deck, 'id' | 'examDate'>, attempts: Attempt[]): Map<string, Memory> {
  const map = new Map<string, Memory>()
  const own = attempts.filter((a) => a.deckId === deck.id).sort((a, b) => a.at - b.at)
  for (const a of own) map.set(a.questionId, advance(map.get(a.questionId), a, deck.examDate))
  return map
}

export const isDue = (m: Memory, today: string) => m.lastCorrect && m.dueDay <= today

export interface Workload {
  slipped: Question[]
  due: Question[]
  fresh: Question[]
  nemeses: Question[]
  counts: Record<MemoryState, number>
  /** Reviews falling due on each of the next seven days, today first. */
  forecast: number[]
}

export function workload(deck: Deck, memory: Map<string, Memory>, now: number, topicId: TopicFilter = 'all'): Workload {
  const today = dayKey(now)
  const counts: Record<MemoryState, number> = { new: 0, slipped: 0, learning: 0, solid: 0 }
  const out: Workload = { slipped: [], due: [], fresh: [], nemeses: [], counts, forecast: Array.from({ length: 7 }, () => 0) }
  for (const q of deck.questions) {
    if (topicId !== 'all' && q.topicId !== topicId) continue
    const m = memory.get(q.id)
    counts[stateOf(m)]++
    if (!m) {
      out.fresh.push(q)
      continue
    }
    if (!m.lastCorrect) out.slipped.push(q)
    else if (isDue(m, today)) out.due.push(q)
    if (m.nemesis) out.nemeses.push(q)
    const offset = Math.max(0, daysBetween(today, m.dueDay))
    if (offset < 7) out.forecast[offset]!++
  }
  const at = (q: Question) => memory.get(q.id)!
  out.slipped.sort((a, b) => at(a).lastAt - at(b).lastAt)
  out.due.sort((a, b) => at(a).dueDay.localeCompare(at(b).dueDay))
  out.nemeses.sort((a, b) => at(b).misses - at(a).misses)
  return out
}

/** Seconds a question usually takes this learner: the median of recent answers. */
export function typicalPace(deck: Deck, attempts: Attempt[]): number {
  const own = attempts.filter((a) => a.deckId === deck.id).slice(-60).map((a) => a.elapsedMs / 1000).sort((a, b) => a - b)
  return own.length >= 5 ? Math.max(own[Math.floor(own.length / 2)]!, 5) : (deck.targetPaceSec ?? 45)
}

/** What the next day of study will bring back. */
export function comingTomorrow(deck: Deck, memory: Map<string, Memory>, now: number): { count: number; nemeses: number } {
  const next = shiftDay(dayKey(now), 1)
  const back = deck.questions.map((q) => memory.get(q.id)).filter((m): m is Memory => m !== undefined && m.dueDay <= next)
  // A nemesis answered right once falls with the next right answer.
  return { count: back.length, nemeses: back.filter((m) => m.nemesis && m.lastCorrect).length }
}

/* ---------- Building sets ---------- */

const rank: Record<Difficulty, number> = { foundational: 0, intermediate: 1, advanced: 2 }

/** Spreads topics out so the same one rarely comes up twice in a row. */
export function interleave(list: Question[]): Question[] {
  const groups = new Map<string, Question[]>()
  for (const q of list) groups.set(q.topicId, [...(groups.get(q.topicId) ?? []), q])
  const out: Question[] = []
  let last = ''
  while (out.length < list.length) {
    const next = [...groups.entries()].filter(([, qs]) => qs.length).sort((a, b) => b[1].length - a[1].length)
    const pick = next.find(([id]) => id !== last) ?? next[0]!
    out.push(pick[1].shift()!)
    last = pick[0]
  }
  return out
}

function topicAccuracy(deck: Deck, attempts: Attempt[]) {
  const stats = new Map<string, { n: number; c: number }>()
  for (const a of attempts) {
    if (a.deckId !== deck.id) continue
    const s = stats.get(a.topicId) ?? { n: 0, c: 0 }
    s.n++
    if (a.correct) s.c++
    stats.set(a.topicId, s)
  }
  // Topics never practised sit between weak and strong.
  return (id: string) => {
    const s = stats.get(id)
    return s ? s.c / s.n : 0.6
  }
}

export interface DailySet {
  ids: string[]
  slipped: number
  due: number
  fresh: number
  early: number
}

/**
 * Today's set: past slips, then reviews that are due, then new questions from
 * the weakest topics. Slips and reviews are capped so a backlog never becomes
 * the whole session.
 */
export function buildDailySet(deck: Deck, attempts: Attempt[], options: { size: number; now: number; topicId?: TopicFilter; salt?: string }): DailySet {
  const { size, now, topicId = 'all', salt = '' } = options
  const memory = buildMemory(deck, attempts)
  const load = workload(deck, memory, now, topicId)
  const today = dayKey(now)
  const random = seededRandom(`${deck.id}|${today}|${salt}`)
  const accuracy = topicAccuracy(deck, attempts)

  const picked = new Map<string, 'slipped' | 'due' | 'fresh' | 'early'>()
  const take = (list: Question[], kind: 'slipped' | 'due' | 'fresh' | 'early', limit: number) => {
    let n = 0
    for (const q of list) {
      if (picked.size >= size || n >= limit) break
      if (picked.has(q.id)) continue
      picked.set(q.id, kind)
      n++
    }
  }
  const fresh = shuffle(load.fresh, random).sort((a, b) => accuracy(a.topicId) - accuracy(b.topicId) || rank[a.difficulty] - rank[b.difficulty])

  // Today's own misses do not add to the day's count again, so they only fill what nothing else can.
  const slips = load.slipped.filter((q) => memory.get(q.id)!.lastDay !== today)
  take(slips, 'slipped', Math.ceil(size * 0.4))
  take(load.due, 'due', Math.ceil(size * 0.5))
  take(fresh, 'fresh', size)
  take(load.due, 'due', size)
  take(slips, 'slipped', size)
  // Nothing else left: review early, shakiest first, but never what was already right today.
  if (picked.size < size) {
    const early = deck.questions
      .filter((q) => (topicId === 'all' || q.topicId === topicId) && memory.has(q.id) && memory.get(q.id)!.lastDay !== today)
      .sort((a, b) => memory.get(a.id)!.step - memory.get(b.id)!.step || memory.get(a.id)!.dueDay.localeCompare(memory.get(b.id)!.dueDay))
    take(early, 'early', size)
    take(load.slipped, 'slipped', size)
  }

  const kinds = [...picked.values()]
  const count = (k: string) => kinds.filter((x) => x === k).length
  const questions = deck.questions.filter((q) => picked.has(q.id))
  return {
    ids: interleave(shuffle(questions, random)).map((q) => q.id),
    slipped: count('slipped'),
    due: count('due'),
    fresh: count('fresh'),
    early: count('early'),
  }
}

/** Gauntlet order: gets harder as it goes; within a level, questions you miss most come first. */
export function buildGauntlet(deck: Deck, attempts: Attempt[], topicId: TopicFilter, salt: string): string[] {
  const memory = buildMemory(deck, attempts)
  const random = seededRandom(`${deck.id}|gauntlet|${salt}`)
  const missRate = (q: Question) => {
    const m = memory.get(q.id)
    return m ? m.misses / m.seen : 0.5
  }
  return shuffle(deck.questions.filter((q) => topicId === 'all' || q.topicId === topicId), random)
    .map((q) => ({ q, key: rank[q.difficulty] * 10 - missRate(q) * 3 + random() * 2 }))
    .sort((a, b) => a.key - b.key)
    .map(({ q }) => q.id)
}

/** Every question whose last answer was wrong, oldest slip first. */
export function buildSlips(deck: Deck, attempts: Attempt[], topicId: TopicFilter, now: number): string[] {
  return workload(deck, buildMemory(deck, attempts), now, topicId).slipped.map((q) => q.id)
}

/** A ten-question wager round: a mix of what you have met before and what you have not. */
export function buildWager(deck: Deck, attempts: Attempt[], topicId: TopicFilter, now: number, salt: string): string[] {
  const memory = buildMemory(deck, attempts)
  const today = dayKey(now)
  const random = seededRandom(`${deck.id}|wager|${today}|${salt}`)
  const pool = shuffle(deck.questions.filter((q) => topicId === 'all' || q.topicId === topicId), random)
  const rested = pool.filter((q) => memory.get(q.id)?.lastDay !== today)
  const recent = pool.filter((q) => memory.get(q.id)?.lastDay === today)
  return interleave([...rested, ...recent].slice(0, 10)).map((q) => q.id)
}
