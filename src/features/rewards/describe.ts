import { INK_COLORS, type Award } from './model/ink'
import { questText } from './model/quests'
import type { RewardEvent } from './model/state'

const days = (n: number) => `${n}-day streak`

/** One line per event, used by toasts and the end-of-session summary. */
export function describeEvent(e: RewardEvent): string {
  switch (e.type) {
    case 'goal':
      return `Daily goal reached: ${e.goal} questions`
    case 'streak':
      return e.days > 1 ? `${days(e.days)}. Today counts` : 'Today counts. A streak starts here'
    case 'rest-day':
      return 'You earned a rest day'
    case 'quest':
      return `${questText(e.quest)}: done, +${e.ink} ink`
    case 'quests':
      return 'All of today’s quests are done'
    case 'level': {
      const color = INK_COLORS.find((c) => c.id === e.inkColor)
      return `Level ${e.level}${e.newRank ? `. You are now ${/^[AEIOU]/.test(e.rank) ? 'an' : 'a'} ${e.rank}` : ''}${color ? `. ${color.name} ink unlocked` : ''}`
    }
    case 'bonus':
      return `${e.label}: +${e.ink} ink`
    case 'record':
      return e.label
  }
}

const ago = (n: number | null) => (n === 1 ? 'from yesterday' : `after ${n} days`)

/** Why an answer earned what it did, in one phrase. */
export function awardNote(a: Award): string {
  const run = a.bonus > 0 ? `, ×${a.multiplier} for a run of ${a.run}` : ''
  switch (a.kind) {
    case 'nemesis':
      return `Nemesis beaten. It used to catch you every time${run}`
    case 'fixed':
      return `You missed this before. Not today${run}`
    case 'remembered':
      return `Remembered ${ago(a.daysSince)}${run}`
    case 'won-back':
      return `Won back. It returns tomorrow to check${run}`
    case 'new':
      return `New one${run}`
    case 'early':
      return 'Ahead of schedule'
    case 'repeat':
      return 'Already right today, so just a drop'
    case 'miss':
      return 'for trying it. This one comes back'
  }
}
