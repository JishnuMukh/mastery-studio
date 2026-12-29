import { dayKey } from '@/lib/day'
import type { Deck, TopicAccent } from '@/types/deck'
import type { Attempt } from '@/types/progress'
import { INK_COLORS, levelFor, rankFor, scoreAnswer, type Award, type AwardKind } from './ink'
import { advance, type Memory } from './memory'
import { questInk, questProgress, type Quest } from './quests'
import { SPARE_INK, rollSeal, sealById, type EarnedSeal, type SealDesign, type SealReason } from './seals'
import { bestStreak, currentStreak, MAX_REST_DAYS, REST_DAY_EVERY, restDaysNeeded, STREAK_MIN, type StreakInput } from './streak'

/** Everything the reward system remembers, stored under the `rewards` key. Pure data and pure functions. */
export interface DayLog {
  /** Different questions answered. */
  answers: number
  correct: number
  ink: number
  /** Enough study for the day to join the streak. */
  counted: boolean
  goalMet: boolean
  kinds: Record<AwardKind, number>
  bestRun: number
  topics: string[]
  wagers: number
  gauntlet: number
  exams: number
  labs: number
  traps: number
}

export interface PendingSeal {
  reason: SealReason
  at: number
  accent: TopicAccent
  /** Name of the topic being studied when it was earned. */
  topic?: string
}

/** What was being studied: gives a seal its colour and its story. */
export interface Origin {
  accent: TopicAccent
  topic?: string
}

export interface RewardsState {
  version: 1
  ink: number
  goal: number
  days: Record<string, DayLog>
  restDays: number
  rested: string[]
  seals: EarnedSeal[]
  pending: PendingSeal[]
  /** One-time awards already paid, e.g. `lab:<deck>:<challenge>`. */
  claimed: string[]
  quests: { day: string; items: Quest[]; done: number[] }
  records: { run: number; gauntlet: Record<string, number>; nemeses: number }
  inkColor: string
  sound: boolean
}

export const GOALS = [5, 10, 20, 30] as const
export const emptyRewards: RewardsState = {
  version: 1,
  ink: 0,
  goal: 10,
  days: {},
  restDays: 1,
  rested: [],
  seals: [],
  pending: [],
  claimed: [],
  quests: { day: '', items: [], done: [] },
  records: { run: 0, gauntlet: {}, nemeses: 0 },
  inkColor: 'ultramarine',
  sound: false,
}

const noKinds = (): Record<AwardKind, number> => ({ new: 0, remembered: 0, fixed: 0, 'won-back': 0, nemesis: 0, early: 0, repeat: 0, miss: 0 })
export const emptyDay = (): DayLog => ({ answers: 0, correct: 0, ink: 0, counted: false, goalMet: false, kinds: noKinds(), bestRun: 0, topics: [], wagers: 0, gauntlet: 0, exams: 0, labs: 0, traps: 0 })

/** Things worth telling the learner about, in the order they happened. */
export type RewardEvent =
  | { type: 'goal'; goal: number }
  | { type: 'streak'; days: number }
  | { type: 'rest-day' }
  | { type: 'quest'; quest: Quest; ink: number }
  | { type: 'quests' }
  | { type: 'level'; level: number; rank: string; newRank: boolean; inkColor: string | null }
  | { type: 'bonus'; label: string; ink: number }
  /** Replaces an earlier record of the same kind in a session, so one long run is one record. */
  | { type: 'record'; of: 'run' | 'gauntlet'; label: string; first?: boolean }

export const streakInput = (s: RewardsState): StreakInput => ({
  studied: new Set(Object.entries(s.days).filter(([, d]) => d.counted).map(([k]) => k)),
  rested: new Set(s.rested),
})
export const streakOf = (s: RewardsState, now: number) => currentStreak(streakInput(s), dayKey(now))
export const bestStreakOf = (s: RewardsState) => bestStreak(streakInput(s))

function touchDay(s: RewardsState, today: string): [RewardsState, DayLog] {
  const log = s.days[today] ? { ...s.days[today], kinds: { ...s.days[today].kinds }, topics: [...s.days[today].topics] } : emptyDay()
  return [{ ...s, days: { ...s.days, [today]: log } }, log]
}

/** Pays out goals, streaks, quests and levels after a change. Mutates only the fresh copies it is given. */
function settle(before: RewardsState, s: RewardsState, log: DayLog, now: number, origin: Origin, available: number): RewardEvent[] {
  const today = dayKey(now)
  const events: RewardEvent[] = []
  const pay = (ink: number) => {
    s.ink += ink
    log.ink += ink
  }
  const owe = (reason: SealReason) => {
    s.pending = [...s.pending, { reason, at: now, accent: origin.accent, ...(origin.topic ? { topic: origin.topic } : {}) }]
  }

  if (!log.counted && log.answers >= Math.min(STREAK_MIN, Math.max(available, 1))) {
    log.counted = true
    const { streak } = currentStreak(streakInput(s), today)
    events.push({ type: 'streak', days: streak })
    if (streak > 0 && streak % REST_DAY_EVERY === 0) {
      owe('streak')
      if (s.restDays < MAX_REST_DAYS) {
        s.restDays++
        events.push({ type: 'rest-day' })
      }
    }
  }
  if (!log.goalMet && log.answers >= Math.min(s.goal, Math.max(available, 1))) {
    log.goalMet = true
    owe('goal')
    events.push({ type: 'goal', goal: s.goal })
  }
  if (s.quests.day === today) {
    const done = [...s.quests.done]
    s.quests.items.forEach((quest, i) => {
      if (done.includes(i) || questProgress(quest, log) < quest.target) return
      done.push(i)
      pay(questInk(quest))
      events.push({ type: 'quest', quest, ink: questInk(quest) })
    })
    if (done.length !== s.quests.done.length) {
      s.quests = { ...s.quests, done }
      if (done.length === s.quests.items.length) {
        owe('quests')
        events.push({ type: 'quests' })
      }
    }
  }
  const from = levelFor(before.ink).level
  const to = levelFor(s.ink).level
  for (let level = from + 1; level <= to; level++) {
    owe('level')
    events.push({ type: 'level', level, rank: rankFor(level), newRank: rankFor(level) !== rankFor(level - 1), inkColor: INK_COLORS.find((c) => c.level === level)?.id ?? null })
  }
  return events
}

export interface Outcome {
  state: RewardsState
  awards: Award[]
  events: RewardEvent[]
  run: number
}

/** Scores a batch of checked answers (one in practice, all of them when an exam ends). */
export function applyAnswers(
  prev: RewardsState,
  input: { attempts: Attempt[]; deck: Deck; memory: Map<string, Memory>; answeredToday: ReadonlySet<string>; run: number; runs: boolean; now: number },
): Outcome {
  const { attempts, deck, memory, answeredToday, runs, now } = input
  if (!attempts.length) return { state: prev, awards: [], events: [], run: input.run }
  const [state, log] = touchDay(prev, dayKey(now))
  const byId = new Map(deck.questions.map((q) => [q.id, q]))
  const awards: Award[] = []
  let run = input.run
  let from: Origin = { accent: 'ochre' }
  let bestRun = 0
  for (const a of attempts) {
    const q = byId.get(a.questionId)
    if (!q) continue
    const award = scoreAnswer({ attempt: a, difficulty: q.difficulty, before: memory.get(a.questionId), run, runs })
    run = award.run
    awards.push(award)
    state.ink += award.total
    log.ink += award.total
    log.kinds[award.kind]++
    if (!answeredToday.has(`${a.deckId}:${a.questionId}`)) log.answers++
    if (a.correct) log.correct++
    if (!log.topics.includes(a.topicId)) log.topics.push(a.topicId)
    bestRun = Math.max(bestRun, run)
    const topic = deck.topics.find((t) => t.id === a.topicId)
    if (topic) from = { accent: topic.accent, topic: topic.name }
  }
  log.bestRun = Math.max(log.bestRun, bestRun)
  const beaten = awards.filter((a) => a.kind === 'nemesis').length
  state.records = { ...state.records, run: Math.max(state.records.run, bestRun), nemeses: state.records.nemeses + beaten }
  const events = settle(prev, state, log, now, from, deck.questions.length)
  // Beating an old record matters once there is a record worth beating.
  if (bestRun > prev.records.run && prev.records.run >= 5) events.push({ type: 'record', of: 'run', label: `Longest run yet: ${bestRun}` })
  return { state, awards, events, run }
}

export type Activity =
  | { type: 'wager'; chips: number }
  | { type: 'gauntlet'; deckId: string; score: number }
  | { type: 'exam' }
  | { type: 'lab'; key: string; ink: number }
  | { type: 'trap'; key: string }

/** Wager chips convert to ink; a losing round pays nothing but costs nothing either. */
export const CHIP_INK = 3
export const TRAP_INK = 3

export function applyActivity(prev: RewardsState, activity: Activity, input: Origin & { now: number; available: number }): Outcome {
  const [state, log] = touchDay(prev, dayKey(input.now))
  const extra: RewardEvent[] = []
  const pay = (label: string, ink: number) => {
    if (ink <= 0) return
    state.ink += ink
    log.ink += ink
    extra.push({ type: 'bonus', label, ink })
  }
  switch (activity.type) {
    case 'wager':
      log.wagers++
      pay('Chips cashed in', Math.max(0, activity.chips) * CHIP_INK)
      break
    case 'gauntlet': {
      const best = prev.records.gauntlet[activity.deckId] ?? 0
      log.gauntlet = Math.max(log.gauntlet, activity.score)
      if (activity.score > best) {
        state.records = { ...state.records, gauntlet: { ...state.records.gauntlet, [activity.deckId]: activity.score } }
        extra.push({ type: 'record', of: 'gauntlet', first: best === 0, label: best ? `New Gauntlet best: ${activity.score}` : `First Gauntlet run: ${activity.score}` })
      }
      break
    }
    case 'exam':
      log.exams++
      break
    case 'lab':
    case 'trap': {
      if (prev.claimed.includes(activity.key)) return { state: prev, awards: [], events: [], run: 0 }
      state.claimed = [...state.claimed, activity.key]
      if (activity.type === 'lab') {
        log.labs++
        pay('Challenge graded', activity.ink)
      } else {
        log.traps++
        pay('Trap reviewed', TRAP_INK)
      }
      break
    }
  }
  const events = settle(prev, state, log, input.now, input, input.available)
  return { state, awards: [], events: [...extra, ...events], run: 0 }
}

/** A new daily goal can be one today has already met. */
export function changeGoal(prev: RewardsState, goal: number, input: Origin & { now: number; available: number }): Outcome {
  if (!prev.days[dayKey(input.now)]) return { state: { ...prev, goal }, awards: [], events: [], run: 0 }
  const [state, log] = touchDay({ ...prev, goal }, dayKey(input.now))
  return { state, awards: [], events: settle(prev, state, log, input.now, input, input.available), run: 0 }
}

/** Presses the oldest waiting seal. With the set complete it becomes ink instead, which can reach a new level. */
export function pressSeal(prev: RewardsState, random: () => number, now: number): { state: RewardsState; seal: SealDesign | null; events: RewardEvent[] } {
  const [next, ...rest] = prev.pending
  if (!next) return { state: prev, seal: null, events: [] }
  const seal = rollSeal(prev.seals, random)
  if (!seal) {
    const [state, log] = touchDay({ ...prev, pending: rest, ink: prev.ink + SPARE_INK }, dayKey(now))
    log.ink += SPARE_INK
    return { state, seal: null, events: settle(prev, state, log, now, next, Infinity) }
  }
  return { state: { ...prev, pending: rest, seals: [...prev.seals, { id: seal.id, at: now, reason: next.reason, accent: next.accent, ...(next.topic ? { topic: next.topic } : {}) }] }, seal, events: [] }
}

/** Runs once per visit: spends rest days on missed days so a short break keeps the streak. */
export function spendRestDays(prev: RewardsState, now: number): { state: RewardsState; used: number } {
  const needed = restDaysNeeded(streakInput(prev), dayKey(now), prev.restDays)
  if (!needed.length) return { state: prev, used: 0 }
  return { state: { ...prev, restDays: prev.restDays - needed.length, rested: [...prev.rested, ...needed] }, used: needed.length }
}

/** Credits answers recorded before rewards existed by replaying them in order. */
export function seedFromHistory(decks: Deck[], attempts: Attempt[]): RewardsState {
  const state: RewardsState = { ...emptyRewards, days: {}, records: { ...emptyRewards.records, gauntlet: {} } }
  const deckById = new Map(decks.map((d) => [d.id, d]))
  const memory = new Map<string, Memory>()
  const answered = new Set<string>()
  for (const a of [...attempts].sort((x, y) => x.at - y.at)) {
    const deck = deckById.get(a.deckId)
    const q = deck?.questions.find((x) => x.id === a.questionId)
    if (!deck || !q) continue
    const day = dayKey(a.at)
    const key = `${a.deckId}:${a.questionId}`
    const log = (state.days[day] ??= emptyDay())
    const award = scoreAnswer({ attempt: a, difficulty: q.difficulty, before: memory.get(key), run: 0, runs: false })
    state.ink += award.total
    log.ink += award.total
    log.kinds[award.kind]++
    if (a.correct) log.correct++
    if (!answered.has(`${day}|${key}`)) log.answers++
    answered.add(`${day}|${key}`)
    if (!log.topics.includes(a.topicId)) log.topics.push(a.topicId)
    // Any study before today keeps its place in the streak; version A had no minimum.
    log.counted = true
    memory.set(key, advance(memory.get(key), a, deck.examDate))
  }
  // Something to open on day one, for work that was done before seals existed.
  const last = attempts.at(-1)
  if (last && state.ink > 0) state.pending = [{ reason: 'history', at: last.at, accent: deckById.get(last.deckId)?.topics.find((t) => t.id === last.topicId)?.accent ?? 'ochre' }]
  return state
}

/* ---------- Reading untrusted data ---------- */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const count = (v: unknown, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0)
/** Dates in milliseconds are larger than any sensible count. */
const time = (v: unknown) => count(v, 8.64e15)
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const DAY = /^\d{4}-\d{2}-\d{2}$/
const ACCENTS = ['ochre', 'lapis', 'moss', 'rosewood', 'teal']
const REASONS = ['goal', 'quests', 'level', 'streak', 'history']
const QUESTS = ['due', 'fix', 'run', 'topics', 'new', 'wager', 'gauntlet', 'exam', 'lab', 'trap']

/** Reads stored or restored rewards. Returns null when there are none. */
export function readRewards(v: unknown): RewardsState | null {
  if (!isObject(v) || v.version !== 1) return null
  const days: Record<string, DayLog> = {}
  if (isObject(v.days)) {
    for (const [k, d] of Object.entries(v.days)) {
      if (!DAY.test(k) || !isObject(d)) continue
      const kinds = noKinds()
      if (isObject(d.kinds)) for (const key of Object.keys(kinds) as AwardKind[]) kinds[key] = count(d.kinds[key])
      days[k] = {
        answers: count(d.answers), correct: count(d.correct), ink: count(d.ink), counted: d.counted === true, goalMet: d.goalMet === true, kinds,
        bestRun: count(d.bestRun), topics: strings(d.topics), wagers: count(d.wagers), gauntlet: count(d.gauntlet), exams: count(d.exams), labs: count(d.labs), traps: count(d.traps),
      }
    }
  }
  const accent = (x: unknown) => (ACCENTS.includes(x as string) ? (x as TopicAccent) : 'ochre')
  const topic = (x: unknown) => (typeof x === 'string' && x ? { topic: x.slice(0, 200) } : {})
  const reason = (x: unknown) => (REASONS.includes(x as string) ? (x as SealReason) : 'goal')
  const list = (x: unknown) => (Array.isArray(x) ? x.filter(isObject) : [])
  const records = isObject(v.records) ? v.records : {}
  const quests = isObject(v.quests) ? v.quests : {}
  const seen = new Set<string>()
  const ink = count(v.ink)
  const color = INK_COLORS.find((c) => c.id === v.inkColor && c.level <= levelFor(ink).level)
  return {
    version: 1,
    ink,
    goal: (GOALS as readonly number[]).includes(v.goal as number) ? (v.goal as number) : emptyRewards.goal,
    days,
    restDays: Math.min(count(v.restDays), MAX_REST_DAYS),
    rested: strings(v.rested).filter((d) => DAY.test(d)),
    seals: list(v.seals)
      .filter((s) => typeof s.id === 'string' && sealById.has(s.id) && !seen.has(s.id) && Boolean(seen.add(s.id)))
      .map((s) => ({ id: s.id as string, at: time(s.at), reason: reason(s.reason), accent: accent(s.accent), ...topic(s.topic) })),
    pending: list(v.pending).slice(0, 1000).map((p) => ({ reason: reason(p.reason), at: time(p.at), accent: accent(p.accent), ...topic(p.topic) })),
    claimed: strings(v.claimed),
    quests: {
      day: typeof quests.day === 'string' ? quests.day : '',
      items: list(quests.items).filter((q) => QUESTS.includes(q.kind as string)).map((q) => ({ kind: q.kind as Quest['kind'], target: Math.max(1, count(q.target)) })),
      done: Array.isArray(quests.done) ? quests.done.map((n) => count(n)) : [],
    },
    records: {
      run: count(records.run),
      gauntlet: isObject(records.gauntlet) ? Object.fromEntries(Object.entries(records.gauntlet).map(([k, n]) => [k, count(n)])) : {},
      nemeses: count(records.nemeses),
    },
    inkColor: color?.id ?? emptyRewards.inkColor,
    sound: v.sound === true,
  }
}
