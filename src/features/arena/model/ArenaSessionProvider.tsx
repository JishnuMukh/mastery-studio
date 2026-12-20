import { createContext, useCallback, useContext, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import type { OptionIndex, Question } from '@/types/deck'
import { createSession, currentId, responseFor, sessionReducer, type QuestionResponse, type SessionState } from './session'

interface ArenaContextValue {
  session: SessionState
  questions: Question[]
  questionMap: Map<string, Question>
  current: Question | undefined
  response: QuestionResponse
  select: (option: OptionIndex) => void
  check: () => void
  next: () => void
  prev: () => void
  goTo: (index: number) => void
  jumpToFirst: () => void
  restart: () => void
  toggleExplanation: (open?: boolean) => void
  /** Open a specific question in Practice mode, switching topic if needed. */
  focusQuestion: (questionId: string) => void
}

const ArenaContext = createContext<ArenaContextValue | null>(null)

export function ArenaSessionProvider({ children }: { children: ReactNode }) {
  const { deck, state, setTopic, setMode } = useStudy()
  const pendingFocus = useRef<string | null>(null)

  const questionMap = useMemo(() => new Map(deck.questions.map((q) => [q.id, q])), [deck])

  const questionIds = useMemo(() => {
    let list = deck.questions
    if (state.topicId !== 'all') list = list.filter((q) => q.topicId === state.topicId)
    if (state.mode === 'review') list = list.filter((q) => state.bookmarkedQuestions.includes(q.id))
    return list.map((q) => q.id)
    // Bookmark edits during a review session must not reshuffle it, so the
    // bookmark list is read only when the session key changes.
  }, [deck, state.topicId, state.mode])

  const key = `${deck.id}|${state.topicId}|${state.mode}`
  const [session, dispatch] = useReducer(sessionReducer, undefined, () => createSession(key, state.mode, questionIds, Date.now()))

  // Adjust state while rendering when the deck, topic or mode changes.
  if (session.key !== key) {
    const focusIndex = pendingFocus.current ? questionIds.indexOf(pendingFocus.current) : -1
    pendingFocus.current = null
    dispatch({ type: 'reset', key, mode: state.mode, questionIds, startIndex: Math.max(focusIndex, 0), now: Date.now() })
  }

  const goTo = useCallback((index: number) => dispatch({ type: 'go', index, now: Date.now() }), [])

  const next = useCallback(() => {
    if (session.completedAt) return
    if (session.index >= session.questionIds.length - 1) dispatch({ type: 'complete', now: Date.now() })
    else dispatch({ type: 'go', index: session.index + 1, now: Date.now() })
  }, [session.completedAt, session.index, session.questionIds.length])

  const prev = useCallback(() => {
    if (session.completedAt) dispatch({ type: 'go', index: session.questionIds.length - 1, now: Date.now() })
    else if (session.index > 0) dispatch({ type: 'go', index: session.index - 1, now: Date.now() })
  }, [session.completedAt, session.index, session.questionIds.length])

  const focusQuestion = useCallback(
    (questionId: string) => {
      const q = questionMap.get(questionId)
      if (!q) return
      const targetKey = `${deck.id}|${q.topicId}|practice`
      if (targetKey === session.key) {
        const index = session.questionIds.indexOf(questionId)
        if (index >= 0) dispatch({ type: 'go', index, now: Date.now() })
        return
      }
      pendingFocus.current = questionId
      setTopic(q.topicId)
      setMode('practice')
    },
    [deck.id, questionMap, session.key, session.questionIds, setMode, setTopic],
  )

  const value = useMemo<ArenaContextValue>(() => {
    const id = currentId(session)
    return {
      session,
      questions: session.questionIds.map((qid) => questionMap.get(qid)).filter((q): q is Question => Boolean(q)),
      questionMap,
      current: id ? questionMap.get(id) : undefined,
      response: responseFor(session, id),
      select: (option) => dispatch({ type: 'select', option, now: Date.now() }),
      check: () => dispatch({ type: 'check', now: Date.now() }),
      next,
      prev,
      goTo,
      jumpToFirst: () => goTo(0),
      restart: () => dispatch({ type: 'reset', key: session.key, mode: session.mode, questionIds: session.questionIds, now: Date.now() }),
      toggleExplanation: (open) => dispatch({ type: 'toggle-explanation', open }),
      focusQuestion,
    }
  }, [session, questionMap, next, prev, goTo, focusQuestion])

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>
}

export function useArena() {
  const ctx = useContext(ArenaContext)
  if (!ctx) throw new Error('useArena must be used inside ArenaSessionProvider')
  return ctx
}
