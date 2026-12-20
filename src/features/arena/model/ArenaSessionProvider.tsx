import { createContext, useCallback, useContext, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import type { OptionIndex, Question } from '@/types/deck'
import type { Attempt } from '@/types/progress'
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
  const { deck, state, setTopic, setMode, recordAttempts } = useStudy()
  const pendingFocus = useRef<string | null>(null)
  /** sessionId:questionId pairs already saved, so revisiting a finished exam never double-counts. */
  const recorded = useRef(new Set<string>())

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

  /** Turn checked responses in `s` into stored attempts. */
  const save = useCallback(
    (s: SessionState, ids: string[], now: number) => {
      const sessionId = `${deck.id}:${s.startedAt}`
      const out: Attempt[] = []
      for (const id of ids) {
        const q = questionMap.get(id)
        const r = responseFor(s, id)
        const dedupe = `${sessionId}:${id}`
        if (!q || r.selected === null || recorded.current.has(dedupe)) continue
        recorded.current.add(dedupe)
        out.push({
          deckId: deck.id,
          questionId: id,
          topicId: q.topicId,
          selected: r.selected,
          correct: r.selected === q.answerIndex,
          elapsedMs: Math.round(r.elapsedMs),
          at: now,
          sessionId,
          mode: s.mode,
        })
      }
      recordAttempts(out)
    },
    [deck.id, questionMap, recordAttempts],
  )

  const check = useCallback(() => {
    const now = Date.now()
    const after = sessionReducer(session, { type: 'check', now })
    const id = currentId(session)
    if (after !== session && id) save(after, [id], now)
    dispatch({ type: 'check', now })
  }, [session, save])

  const next = useCallback(() => {
    const now = Date.now()
    if (session.completedAt) return
    if (session.index >= session.questionIds.length - 1) {
      // Exam answers are graded together, so they are saved when the exam ends.
      if (session.mode === 'exam') save(sessionReducer(session, { type: 'complete', now }), session.questionIds, now)
      dispatch({ type: 'complete', now })
    } else dispatch({ type: 'go', index: session.index + 1, now })
  }, [session, save])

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
      check,
      next,
      prev,
      goTo,
      jumpToFirst: () => goTo(0),
      restart: () => dispatch({ type: 'reset', key: session.key, mode: session.mode, questionIds: session.questionIds, now: Date.now() }),
      toggleExplanation: (open) => dispatch({ type: 'toggle-explanation', open }),
      focusQuestion,
    }
  }, [session, questionMap, check, next, prev, goTo, focusQuestion])

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>
}

export function useArena() {
  const ctx = useContext(ArenaContext)
  if (!ctx) throw new Error('useArena must be used inside ArenaSessionProvider')
  return ctx
}
