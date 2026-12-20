import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { demoDecks } from '@/data/demo'
import type { Deck, StudyMode, Topic, TopicFilter } from '@/types/deck'
import { emptyChallenge, studyReducer, type ChallengeProgress, type StudyState } from './studyState'

interface StudyContextValue {
  decks: Deck[]
  deck: Deck
  topic: Topic | null
  state: StudyState
  topicById: (id: string) => Topic | undefined
  challengeProgress: (id: string) => ChallengeProgress
  setDeck: (deckId: string) => void
  setTopic: (topicId: TopicFilter) => void
  setMode: (mode: StudyMode) => void
  toggleQuestionBookmark: (questionId: string) => void
  toggleTrapReviewed: (trapId: string) => void
  toggleTrapBookmark: (trapId: string) => void
  updateChallenge: (challengeId: string, patch: Partial<ChallengeProgress>) => void
}

const StudyContext = createContext<StudyContextValue | null>(null)

export function StudyProvider({ children, decks = demoDecks }: { children: ReactNode; decks?: Deck[] }) {
  const [state, dispatch] = useReducer(studyReducer, {
    deckId: decks[0]!.id,
    topicId: 'all',
    mode: 'practice',
    bookmarkedQuestions: ['algo-2'],
    reviewedTraps: [],
    bookmarkedTraps: [],
    challenges: { 'ch-two-sum': { status: 'solid', hintsShown: 1, solutionShown: true } },
  })

  const value = useMemo<StudyContextValue>(() => {
    const deck = decks.find((d) => d.id === state.deckId) ?? decks[0]!
    const topicById = (id: string) => deck.topics.find((t) => t.id === id)
    return {
      decks,
      deck,
      topic: state.topicId === 'all' ? null : (topicById(state.topicId) ?? null),
      state,
      topicById,
      challengeProgress: (id) => state.challenges[id] ?? emptyChallenge,
      setDeck: (deckId) => dispatch({ type: 'set-deck', deckId }),
      setTopic: (topicId) => dispatch({ type: 'set-topic', topicId }),
      setMode: (mode) => dispatch({ type: 'set-mode', mode }),
      toggleQuestionBookmark: (questionId) => dispatch({ type: 'toggle-question-bookmark', questionId }),
      toggleTrapReviewed: (trapId) => dispatch({ type: 'toggle-trap-reviewed', trapId }),
      toggleTrapBookmark: (trapId) => dispatch({ type: 'toggle-trap-bookmark', trapId }),
      updateChallenge: (challengeId, patch) => dispatch({ type: 'update-challenge', challengeId, patch }),
    }
  }, [decks, state])

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
}

export function useStudy() {
  const ctx = useContext(StudyContext)
  if (!ctx) throw new Error('useStudy must be used inside StudyProvider')
  return ctx
}
