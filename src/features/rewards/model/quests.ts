import { seededRandom, shuffle } from '@/lib/day'
import type { DayLog } from './state'

export type QuestKind = 'due' | 'fix' | 'run' | 'topics' | 'new' | 'wager' | 'gauntlet' | 'exam' | 'lab' | 'trap'

export interface Quest {
  kind: QuestKind
  target: number
}

/** Quests that need a whole game or a written answer pay more than ones the daily set finishes for you. */
export const questInk = (q: Quest) => ({ due: 25, fix: 25, run: 20, topics: 15, new: 20, wager: 35, gauntlet: 40, exam: 50, lab: 40, trap: 15 })[q.kind]
/** Until this many days of study, only quests a first-timer can finish without learning a new game. */
const SETTLED_IN = 3

/** What the open deck can offer today. Targets stay below it, so a miss or two never puts a quest out of reach. */
export interface QuestSupply {
  questions: number
  due: number
  slipped: number
  fresh: number
  topics: number
  openChallenges: number
  openTraps: number
  gauntletBest: number
  /** Days studied before today. */
  daysStudied: number
}

export function pickQuests(supply: QuestSupply, day: string): Quest[] {
  const settled = supply.daysStudied >= SETTLED_IN
  /** Finished by simply doing the daily set. */
  const daily: Quest[] = []
  const pool: Quest[] = []
  // Reviews and slips come first when there are any: they are worth the most.
  const priority: Quest[] = []
  if (supply.slipped >= 2) priority.push({ kind: 'fix', target: Math.min(supply.slipped, 3) })
  if (supply.due >= 4) priority.push({ kind: 'due', target: Math.min(Math.floor(supply.due * 0.6), 8) })
  if (supply.questions >= 8) daily.push({ kind: 'run', target: settled ? 6 : 3 })
  if (supply.topics >= 3) daily.push({ kind: 'topics', target: 3 })
  if (supply.fresh >= 8) daily.push({ kind: 'new', target: 5 })
  if (supply.questions >= 5) pool.push({ kind: 'wager', target: 1 })
  if (settled && supply.questions >= 5) pool.push({ kind: 'exam', target: 1 })
  if (settled && supply.questions >= 12) pool.push({ kind: 'gauntlet', target: Math.min(Math.max(8, supply.gauntletBest), supply.questions) })
  if (settled && supply.openChallenges) pool.push({ kind: 'lab', target: 1 })
  if (supply.openTraps >= 2) pool.push({ kind: 'trap', target: 2 })
  const random = seededRandom(`quests|${day}`)
  const [easy, ...others] = shuffle(daily, random)
  // One quest always falls out of the daily set, so finishing it is never for nothing.
  const sure = priority.length || !easy ? [] : [easy]
  const rest = shuffle([...pool, ...(sure.length || !easy ? others : [easy, ...others])], random)
  return [...priority, ...sure, ...rest].slice(0, 3)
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
