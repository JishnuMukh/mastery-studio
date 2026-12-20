import type { StudyMode, TopicFilter } from '@/types/deck'
import type { ChallengeStatus } from '@/types/progress'

/**
 * Learner-facing study state. Phase 1 keeps it in memory; a persistence
 * layer (IndexedDB) can hydrate and subscribe to this same shape later.
 */
export interface ChallengeProgress {
  status: ChallengeStatus
  draft?: string
  hintsShown: number
  solutionShown: boolean
}

export interface StudyState {
  deckId: string
  topicId: TopicFilter
  mode: StudyMode
  bookmarkedQuestions: string[]
  reviewedTraps: string[]
  bookmarkedTraps: string[]
  challenges: Record<string, ChallengeProgress>
}

export type StudyAction =
  | { type: 'set-deck'; deckId: string }
  | { type: 'set-topic'; topicId: TopicFilter }
  | { type: 'set-mode'; mode: StudyMode }
  | { type: 'toggle-question-bookmark'; questionId: string }
  | { type: 'toggle-trap-reviewed'; trapId: string }
  | { type: 'toggle-trap-bookmark'; trapId: string }
  | { type: 'update-challenge'; challengeId: string; patch: Partial<ChallengeProgress> }

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

export const emptyChallenge: ChallengeProgress = { status: 'not-started', hintsShown: 0, solutionShown: false }

export function studyReducer(state: StudyState, action: StudyAction): StudyState {
  switch (action.type) {
    case 'set-deck':
      return state.deckId === action.deckId ? state : { ...state, deckId: action.deckId, topicId: 'all' }
    case 'set-topic':
      return { ...state, topicId: action.topicId }
    case 'set-mode':
      return { ...state, mode: action.mode }
    case 'toggle-question-bookmark':
      return { ...state, bookmarkedQuestions: toggle(state.bookmarkedQuestions, action.questionId) }
    case 'toggle-trap-reviewed':
      return { ...state, reviewedTraps: toggle(state.reviewedTraps, action.trapId) }
    case 'toggle-trap-bookmark':
      return { ...state, bookmarkedTraps: toggle(state.bookmarkedTraps, action.trapId) }
    case 'update-challenge': {
      const prev = state.challenges[action.challengeId] ?? emptyChallenge
      return { ...state, challenges: { ...state.challenges, [action.challengeId]: { ...prev, ...action.patch } } }
    }
  }
}
