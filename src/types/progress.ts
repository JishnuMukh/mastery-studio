/** Shapes for learner progress. Phase 1 keeps these in memory only. */

export type ChallengeStatus = 'not-started' | 'in-progress' | 'needs-work' | 'partial' | 'solid'
export type SelfGrade = 'needs-work' | 'partial' | 'solid'

export interface TopicMastery {
  topicId: string
  accuracy: number
  answered: number
  minutesSpent: number
  avgPaceSec: number
  /** Accuracy for the most recent sessions, oldest first (0–1). */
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
  targetAccuracy: number
  targetPaceSec: number
  streakDays: number
  topics: TopicMastery[]
  recent: SessionRecord[]
}
