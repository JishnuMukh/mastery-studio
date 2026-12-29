import { seededRandom, shuffle } from '@/lib/day'
import type { DayLog } from './state'

export type QuestKind = 'due' | 'fix' | 'run' | 'topics' | 'new' | 'wager' | 'gauntlet' | 'exam' | 'lab' | 'trap'

export interface Quest {
  kind: QuestKind
  target: number
}
export const QUEST_INK = 25

/** What the open deck can offer today, so a quest is never impossible. */
export interface QuestSupply {
  questions: number
  due: number
  slipped: number
  fresh: number
  topics: number
  openChallenges: number
  openTraps: number
  gauntletBest: number
}

export function pickQuests(supply: QuestSupply, day: string): Quest[] {
  const pool: Quest[] = []
  // Reviews and slips come first when there are any: they are worth the most.
  const priority: Quest[] = []
  if (supply.slipped >= 2) priority.push({ kind: 'fix', target: Math.min(supply.slipped, 3) })
  if (supply.due >= 3) priority.push({ kind: 'due', target: Math.min(supply.due, 8) })
  if (supply.questions >= 8) pool.push({ kind: 'run', target: 6 })
  if (supply.topics >= 3) pool.push({ kind: 'topics', target: 3 })
  if (supply.fresh >= 5) pool.push({ kind: 'new', target: 5 })
  if (supply.questions >= 5) pool.push({ kind: 'wager', target: 1 }, { kind: 'exam', target: 1 })
  if (supply.questions >= 12) pool.push({ kind: 'gauntlet', target: Math.min(Math.max(8, supply.gauntletBest), supply.questions) })
  if (supply.openChallenges) pool.push({ kind: 'lab', target: 1 })
  if (supply.openTraps >= 2) pool.push({ kind: 'trap', target: 2 })
  const picked = [...priority, ...shuffle(pool, seededRandom(`quests|${day}`))].slice(0, 3)
  return picked
}

export function questProgress(q: Quest, log: DayLog | undefined): number {
  if (!log) return 0
  const value = {
    due: log.kinds.remembered + log.kinds.nemesis,
    fix: log.kinds.fixed + log.kinds['won-back'] + log.kinds.nemesis,
    run: log.bestRun,
    topics: log.topics.length,
    new: log.kinds.new,
    wager: log.wagers,
    gauntlet: log.gauntlet,
    exam: log.exams,
    lab: log.labs,
    trap: log.traps,
  }[q.kind]
  return Math.min(value, q.target)
}

export function questText(q: Quest): string {
  const n = q.target
  switch (q.kind) {
    case 'due':
      return `Remember ${n} questions from an earlier day`
    case 'fix':
      return `Get ${n} past mistakes right`
    case 'run':
      return `Get ${n} right in a row`
    case 'topics':
      return `Answer in ${n} different topics`
    case 'new':
      return `Get ${n} new questions right`
    case 'wager':
      return 'Finish a round of Wager'
    case 'gauntlet':
      return `Reach ${n} in the Gauntlet`
    case 'exam':
      return 'Finish an exam'
    case 'lab':
      return 'Grade one challenge in the lab'
    case 'trap':
      return `Review ${n} traps`
  }
}
