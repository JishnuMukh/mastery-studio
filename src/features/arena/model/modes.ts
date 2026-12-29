import { BookmarkCheck, CalendarCheck2, Coins, Gauge, Swords, Target, Wrench, type LucideIcon } from 'lucide-react'
import type { StudyMode } from '@/types/deck'

export interface ModeMeta {
  label: string
  blurb: string
  icon: LucideIcon
  /** `core` modes sit in the toolbar; the rest live in its menu. */
  group: 'core' | 'more'
}

export const modeMeta: Record<StudyMode, ModeMeta> = {
  daily: { label: 'Daily set', blurb: 'What you slipped on, what is due, and something new', icon: CalendarCheck2, group: 'core' },
  practice: { label: 'Practice', blurb: 'Check each answer as you go', icon: Target, group: 'core' },
  exam: { label: 'Exam', blurb: 'Answers revealed at the end', icon: Gauge, group: 'core' },
  gauntlet: { label: 'Gauntlet', blurb: 'Gets harder. Three misses and it ends', icon: Swords, group: 'more' },
  wager: { label: 'Wager', blurb: 'Bet on how sure you are', icon: Coins, group: 'more' },
  slips: { label: 'Fix slips', blurb: 'Every question you last got wrong', icon: Wrench, group: 'more' },
  review: { label: 'Bookmarks', blurb: 'Only your bookmarked questions', icon: BookmarkCheck, group: 'more' },
}
