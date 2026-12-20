import type { StudyMode } from './deck'

/** Shapes for learner progress, persisted in IndexedDB. */

export type ChallengeStatus = 'not-started' | 'in-progress' | 'needs-work' | 'partial' | 'solid'
export type SelfGrade = 'needs-work' | 'partial' | 'solid'

/** One checked answer. Mastery Radar is computed from these. */
export interface Attempt {
  id?: number
  deckId: string
  questionId: string
  topicId: string
  selected: number
  correct: boolean
  elapsedMs: number
  /** Epoch milliseconds. */
  at: number
  sessionId: string
  mode: StudyMode
}

export interface TopicMastery {
  topicId: string
  accuracy: number
  answered: number
  minutesSpent: number
  avgPaceSec: number
  /** Accuracy for the most recent study days, oldest first (0–1). */
  trend: number[]
}

export interface SessionRecord {
  date: string
  answered: number
  accuracy: number
  minutes: number
}

export interface MasterySnapshot {
  deckId: string
  overall: number
  answered: number
  targetAccuracy: number
  targetPaceSec: number
  streakDays: number
  /** Whether the streak includes today (false: it ended yesterday). */
  studiedToday: boolean
  topics: TopicMastery[]
  /** Topics in the deck with no answers yet. */
  untouchedTopicIds: string[]
  recent: SessionRecord[]
}
