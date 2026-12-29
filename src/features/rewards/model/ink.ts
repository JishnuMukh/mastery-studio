import { dayKey } from '@/lib/day'
import type { Difficulty } from '@/types/deck'
import type { Attempt } from '@/types/progress'
import type { Memory } from './memory'

/**
 * Ink is what answers earn. It pays for remembering, not for tapping:
 * a review you got right days later beats a new answer, fixing something you
 * used to miss beats both, and repeating the same question today is worth
 * almost nothing.
 */
export type AwardKind = 'new' | 'remembered' | 'fixed' | 'won-back' | 'nemesis' | 'early' | 'repeat' | 'miss'

export const BASE_INK: Record<AwardKind, number> = {
  new: 10,
  remembered: 15,
  fixed: 20,
  'won-back': 10,
  nemesis: 40,
  early: 5,
  repeat: 2,
  miss: 2,
}
const DIFFICULTY_BONUS: Record<Difficulty, number> = { foundational: 0, intermediate: 2, advanced: 5 }

/** Answers faster than this cannot have involved reading the question. */
export const TOO_FAST_MS = 1000

/* ---------- Runs ---------- */

export const RUN_TIERS = [
  { at: 3, multiplier: 1.2 },
  { at: 6, multiplier: 1.5 },
  { at: 10, multiplier: 2 },
] as const

export const runTier = (run: number) => RUN_TIERS.filter((t) => run >= t.at).length
export const runMultiplier = (run: number) => RUN_TIERS[runTier(run) - 1]?.multiplier ?? 1
/** A miss drops one tier instead of wiping the run. */
export const runAfterMiss = (run: number) => RUN_TIERS[runTier(run) - 2]?.at ?? 0
/** Correct answers still needed for the next tier; 0 at the top. */
export const toNextTier = (run: number) => {
  const next = RUN_TIERS[runTier(run)]
  return next ? next.at - run : 0
}

/* ---------- Scoring one answer ---------- */

export interface Award {
  questionId: string
  kind: AwardKind
  correct: boolean
  base: number
  /** Extra ink from the run multiplier. */
  bonus: number
  total: number
  multiplier: number
  /** Run length after this answer. */
  run: number
  tierUp: boolean
  /** Whole days since the question was last answered, for "remembered after 6 days". */
  daysSince: number | null
}

export function scoreAnswer(input: {
  attempt: Pick<Attempt, 'questionId' | 'correct' | 'elapsedMs' | 'at'>
  difficulty: Difficulty
  before: Memory | undefined
  run: number
  /** Exams are graded together, so no run builds during one. */
  runs: boolean
}): Award {
  const { attempt, difficulty, before, run, runs } = input
  const today = dayKey(attempt.at)
  const seenToday = before?.lastDay === today
  const daysSince = before ? Math.round((new Date(`${today}T00:00`).getTime() - new Date(`${before.lastDay}T00:00`).getTime()) / 86_400_000) : null
  const make = (kind: AwardKind, base: number, multiplier: number, nextRun: number): Award => {
    const total = Math.round(base * multiplier)
    return { questionId: attempt.questionId, kind, correct: attempt.correct, base, bonus: total - base, total, multiplier, run: nextRun, tierUp: runTier(nextRun) > runTier(run), daysSince }
  }

  if (!attempt.correct) return make('miss', seenToday ? 0 : BASE_INK.miss, 1, runs ? runAfterMiss(run) : run)

  let kind: AwardKind
  if (attempt.elapsedMs < TOO_FAST_MS) kind = 'repeat'
  else if (!before) kind = 'new'
  else if (!before.lastCorrect) // Missing on purpose to win it back again pays nothing extra.
    kind = before.rightDay === today ? 'repeat' : seenToday ? 'won-back' : 'fixed'
  // A nemesis falls on the second right answer, once a day or more has passed since the first.
  else if (before.dueDay <= today) kind = before.nemesis ? 'nemesis' : 'remembered'
  else kind = seenToday ? 'repeat' : 'early'

  if (kind === 'repeat') return make(kind, BASE_INK.repeat, 1, run)
  const nextRun = runs ? run + 1 : run
  return make(kind, BASE_INK[kind] + DIFFICULTY_BONUS[difficulty], runs ? runMultiplier(nextRun) : 1, nextRun)
}

export const kindLabel: Record<AwardKind, string> = {
  new: 'New answers',
  remembered: 'Remembered',
  fixed: 'Fixed old slips',
  'won-back': 'Won back',
  nemesis: 'Nemesis beaten',
  early: 'Early reviews',
  repeat: 'Repeats',
  miss: 'Honest misses',
}

/* ---------- Levels ---------- */

/** Ink needed to go from `level` to the next one. */
export const levelCost = (level: number) => 100 + 40 * (level - 1)
/** Total ink at which `level` begins. */
export const levelStart = (level: number) => 100 * (level - 1) + 20 * (level - 1) * (level - 2)

export function levelFor(ink: number) {
  // levelStart solved for the level; stored data can hold any number, so never count up to it.
  let level = Math.max(1, Math.floor(Math.sqrt(4 + ink / 20) - 1))
  while (level > 1 && ink < levelStart(level)) level--
  while (ink >= levelStart(level + 1)) level++
  const start = levelStart(level)
  const cost = levelCost(level)
  return { level, into: ink - start, cost, progress: (ink - start) / cost, toNext: cost - (ink - start) }
}

const RANKS: [number, string][] = [
  [30, 'Laureate'],
  [20, 'Professor'],
  [15, 'Examiner'],
  [10, 'Fellow'],
  [6, 'Scholar'],
  [3, 'Annotator'],
  [1, 'Reader'],
]
export const rankFor = (level: number) => RANKS.find(([at]) => level >= at)![1]

/* ---------- Ink colours, unlocked by level ---------- */

export interface InkColor {
  id: string
  name: string
  level: number
  /** For showing the colour while another one is in use. */
  swatch: string
}
export const INK_COLORS: InkColor[] = [
  { id: 'ultramarine', name: 'Ultramarine', level: 1, swatch: 'light-dark(oklch(0.44 0.17 262), oklch(0.74 0.125 262))' },
  { id: 'verdigris', name: 'Verdigris', level: 3, swatch: 'light-dark(oklch(0.43 0.082 178), oklch(0.74 0.095 178))' },
  { id: 'oxblood', name: 'Oxblood', level: 5, swatch: 'light-dark(oklch(0.4 0.135 12), oklch(0.74 0.12 12))' },
  { id: 'sepia', name: 'Sepia', level: 8, swatch: 'light-dark(oklch(0.41 0.075 58), oklch(0.74 0.085 58))' },
  { id: 'aubergine', name: 'Aubergine', level: 12, swatch: 'light-dark(oklch(0.39 0.12 328), oklch(0.74 0.11 328))' },
  { id: 'irongall', name: 'Iron gall', level: 16, swatch: 'light-dark(oklch(0.27 0.012 75), oklch(0.9 0.01 75))' },
]
export const nextInkColor = (level: number) => INK_COLORS.find((c) => c.level > level) ?? null
