import type { StudyMode, TopicFilter } from '@/types/deck'
import type { ChallengeStatus } from '@/types/progress'

/**
 * Learner state, persisted to IndexedDB under the `study` key.
 * Progress is stored per deck so question ids from different decks never collide.
 */
export interface ChallengeProgress {
  status: ChallengeStatus
  draft?: string
  hintsShown: number
  solutionShown: boolean
}

export interface DeckProgress {
  bookmarkedQuestions: string[]
  reviewedTraps: string[]
  bookmarkedTraps: string[]
  challenges: Record<string, ChallengeProgress>
}

export interface LibraryState {
  deckId: string | null
  topicId: TopicFilter
  mode: StudyMode
  progress: Record<string, DeckProgress>
}

/** The flattened view components read: preferences plus the open deck's progress. */
export interface StudyState extends DeckProgress {
  deckId: string
  topicId: TopicFilter
  mode: StudyMode
}

export type StudyAction =
  | { type: 'hydrate'; state: LibraryState }
  | { type: 'set-deck'; deckId: string | null }
  | { type: 'set-topic'; topicId: TopicFilter }
  | { type: 'set-mode'; mode: StudyMode }
  | { type: 'toggle-question-bookmark'; questionId: string }
  | { type: 'toggle-trap-reviewed'; trapId: string }
  | { type: 'toggle-trap-bookmark'; trapId: string }
  | { type: 'update-challenge'; challengeId: string; patch: Partial<ChallengeProgress> }
  | { type: 'forget-deck'; deckId: string }

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

export const emptyChallenge: ChallengeProgress = { status: 'not-started', hintsShown: 0, solutionShown: false }
export const emptyProgress: DeckProgress = { bookmarkedQuestions: [], reviewedTraps: [], bookmarkedTraps: [], challenges: {} }
export const initialLibrary: LibraryState = { deckId: null, topicId: 'all', mode: 'practice', progress: {} }

function withProgress(state: LibraryState, update: (p: DeckProgress) => DeckProgress): LibraryState {
  if (!state.deckId) return state
  const current = state.progress[state.deckId] ?? emptyProgress
  return { ...state, progress: { ...state.progress, [state.deckId]: update(current) } }
}

export function studyReducer(state: LibraryState, action: StudyAction): LibraryState {
  switch (action.type) {
    case 'hydrate':
      return action.state
    case 'set-deck':
      return state.deckId === action.deckId ? state : { ...state, deckId: action.deckId, topicId: 'all' }
    case 'set-topic':
      return { ...state, topicId: action.topicId }
    case 'set-mode':
      return { ...state, mode: action.mode }
    case 'toggle-question-bookmark':
      return withProgress(state, (p) => ({ ...p, bookmarkedQuestions: toggle(p.bookmarkedQuestions, action.questionId) }))
    case 'toggle-trap-reviewed':
      return withProgress(state, (p) => ({ ...p, reviewedTraps: toggle(p.reviewedTraps, action.trapId) }))
    case 'toggle-trap-bookmark':
      return withProgress(state, (p) => ({ ...p, bookmarkedTraps: toggle(p.bookmarkedTraps, action.trapId) }))
    case 'update-challenge':
      return withProgress(state, (p) => {
        const prev = p.challenges[action.challengeId] ?? emptyChallenge
        return { ...p, challenges: { ...p.challenges, [action.challengeId]: { ...prev, ...action.patch } } }
      })
    case 'forget-deck': {
      const { [action.deckId]: _removed, ...progress } = state.progress
      return { ...state, progress, deckId: state.deckId === action.deckId ? null : state.deckId }
    }
  }
}

/* ---------- Validation of stored or restored state ---------- */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const STATUSES: ChallengeStatus[] = ['not-started', 'in-progress', 'needs-work', 'partial', 'solid']

function readProgress(v: unknown): DeckProgress {
  if (!isObject(v)) return emptyProgress
  const challenges: Record<string, ChallengeProgress> = {}
  if (isObject(v.challenges)) {
    for (const [id, c] of Object.entries(v.challenges)) {
      if (!isObject(c)) continue
      challenges[id] = {
        status: STATUSES.includes(c.status as ChallengeStatus) ? (c.status as ChallengeStatus) : 'not-started',
        hintsShown: typeof c.hintsShown === 'number' ? Math.max(0, Math.floor(c.hintsShown)) : 0,
        solutionShown: c.solutionShown === true,
        ...(typeof c.draft === 'string' ? { draft: c.draft } : {}),
      }
    }
  }
  return {
    bookmarkedQuestions: strings(v.bookmarkedQuestions),
    reviewedTraps: strings(v.reviewedTraps),
    bookmarkedTraps: strings(v.bookmarkedTraps),
    challenges,
  }
}

/** Reads untrusted stored/restored data into a valid LibraryState. */
export function readLibraryState(v: unknown): LibraryState {
  if (!isObject(v)) return initialLibrary
  const progress: Record<string, DeckProgress> = {}
  if (isObject(v.progress)) for (const [id, p] of Object.entries(v.progress)) progress[id] = readProgress(p)
  return {
    deckId: typeof v.deckId === 'string' ? v.deckId : null,
    topicId: typeof v.topicId === 'string' ? v.topicId : 'all',
    mode: v.mode === 'exam' || v.mode === 'review' ? v.mode : 'practice',
    progress,
  }
}
