import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { sendInk } from '@/features/rewards/components/InkFlight'
import { runTier, type Award } from '@/features/rewards/model/ink'
import { buildDailySet, buildGauntlet, buildSlips, buildWager } from '@/features/rewards/model/memory'
import type { Outcome, RewardEvent } from '@/features/rewards/model/state'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { sound } from '@/lib/sound'
import type { OptionIndex, Question, StudyMode, TopicFilter } from '@/types/deck'
import type { Attempt, Confidence } from '@/types/progress'
import { createSession, currentId, responseFor, sessionReducer, STRIKES, tally, type QuestionResponse, type SessionState } from './session'

/** What the current session has earned so far. */
export interface Ledger {
  awards: Award[]
  events: RewardEvent[]
  /** Events set off by one answer, shown with its feedback. */
  moments: Record<string, RewardEvent[]>
}
const emptyLedger: Ledger = { awards: [], events: [], moments: {} }

interface StartOptions {
  mode: StudyMode
  topicId?: TopicFilter
  /** Exactly these questions, instead of the mode's own choice. */
  questionIds?: string[]
  focus?: string
}

interface ArenaContextValue {
  session: SessionState
  questions: Question[]
  questionMap: Map<string, Question>
  current: Question | undefined
  response: QuestionResponse
  /** Right answers in a row, as the reward engine counts them. */
  run: number
  ledger: Ledger
  /** The reward for the question on screen, once it has been checked. */
  award: Award | undefined
  misses: number
  score: number
  chips: number
  select: (option: OptionIndex) => void
  strike: (option: OptionIndex) => void
  setVisible: (on: boolean) => void
  check: (confidence?: Confidence) => void
  next: () => void
  prev: () => void
  goTo: (index: number) => void
  jumpToFirst: () => void
  /** Starts the current mode again; daily sets, wagers and gauntlets draw fresh questions. */
  restart: () => void
  start: (options: StartOptions) => void
  toggleExplanation: (open?: boolean) => void
  /** Open a specific question in Practice mode, switching topic if needed. */
  focusQuestion: (questionId: string) => void
}

const ArenaContext = createContext<ArenaContextValue | null>(null)

/** A hand-picked start, valid only for the deck, topic and mode it was made for. */
interface Draw {
  nonce: number
  base: string
  questionIds?: string[]
  focus?: string
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])

export function ArenaSessionProvider({ children }: { children: ReactNode }) {
  const { deck, state, attempts, setTopic, setMode, recordAttempts } = useStudy()
  const rewards = useRewards()
  const { goal, days } = rewards.state
  /** sessionId:questionId pairs already saved, so revisiting a finished exam never double-counts. */
  const recorded = useRef(new Set<string>())
  const [draw, setDraw] = useState<Draw>({ nonce: 0, base: '' })
  const [earned, setEarned] = useState<{ sessionId: string; run: number; ledger: Ledger }>({ sessionId: '', run: 0, ledger: emptyLedger })

  const questionMap = useMemo(() => new Map(deck.questions.map((q) => [q.id, q])), [deck])
  const base = `${deck.id}|${state.topicId}|${state.mode}`
  const key = `${base}|${draw.nonce}`
  const picked = draw.base === base ? draw : null
  // A hand-picked set belongs to one visit; leaving for another mode or topic forgets it.
  if (draw.base && !picked) setDraw({ nonce: draw.nonce, base: '' })

  /** Deck order, for the modes that simply walk through it. */
  const inOrder = useCallback(() => {
    const list = deck.questions.filter((q) => state.topicId === 'all' || q.topicId === state.topicId)
    return (state.mode === 'review' ? list.filter((q) => state.bookmarkedQuestions.includes(q.id)) : list).map((q) => q.id)
  }, [deck, state.topicId, state.mode, state.bookmarkedQuestions])

  /** Pure: the same inputs always give the same questions, so rendering twice is safe. */
  const drawQuestions = (): string[] => {
    if (picked?.questionIds) return picked.questionIds.filter((id) => questionMap.has(id))
    const now = Date.now()
    const salt = String(draw.nonce)
    const { topicId } = state
    switch (state.mode) {
      case 'daily': {
        // Coming back mid-day continues towards the goal; after it, a set is a full extra helping.
        const done = days[rewards.today]?.answers ?? 0
        return buildDailySet(deck, attempts, { size: done < goal ? goal - done : goal, now, topicId, salt }).ids
      }
      case 'gauntlet':
        return buildGauntlet(deck, attempts, topicId, `${now >> 16}|${salt}`)
      case 'wager':
        return buildWager(deck, attempts, topicId, now, salt)
      case 'slips':
        return buildSlips(deck, attempts, topicId, now)
      default:
        return inOrder()
    }
  }

  const [session, dispatch] = useReducer(sessionReducer, undefined, () => createSession(key, state.mode, drawQuestions(), Date.now()))

  // Adjust state while rendering when the deck, topic, mode or draw changes.
  if (session.key !== key) {
    const questionIds = drawQuestions()
    const startIndex = picked?.focus ? questionIds.indexOf(picked.focus) : 0
    dispatch({ type: 'reset', key, mode: state.mode, questionIds, startIndex: Math.max(startIndex, 0), now: Date.now() })
  }

  // Editing the deck mid-session: new questions join, deleted ones leave, answers stay.
  useEffect(() => {
    const kept = session.questionIds.filter((id) => questionMap.has(id))
    const walks = (session.mode === 'practice' || session.mode === 'exam') && !picked?.questionIds
    const target = session.completedAt ? kept : walks || !session.questionIds.length ? (walks ? inOrder() : drawQuestions()) : kept
    if (!sameList(target, session.questionIds)) dispatch({ type: 'sync', questionIds: target, now: Date.now() })
    // Only a deck edit should trigger this; everything else goes through the key.
  }, [deck])

  const sessionId = `${deck.id}:${session.startedAt}`
  const mine = earned.sessionId === sessionId
  const run = mine ? earned.run : 0
  const ledger = mine ? earned.ledger : emptyLedger

  const bank = useCallback(
    (outcome: Outcome, questionId?: string) => {
      setEarned((prev) => {
        const old = prev.sessionId === sessionId ? prev : { sessionId, run: 0, ledger: emptyLedger }
        return {
          sessionId,
          run: outcome.awards.length ? outcome.run : old.run,
          ledger: {
            awards: [...old.ledger.awards, ...outcome.awards],
            events: [...old.ledger.events.filter((e) => e.type !== 'record' || !outcome.events.some((n) => n.type === 'record' && n.of === e.of)), ...outcome.events],
            // A growing record run is told once, at the end.
            moments: questionId ? { ...old.ledger.moments, [questionId]: outcome.events.filter((e) => e.type !== 'record') } : old.ledger.moments,
          },
        }
      })
    },
    [sessionId],
  )

  const setVisible = useCallback((on: boolean) => dispatch({ type: 'visible', on, now: Date.now() }), [])
  const goTo = useCallback((index: number) => dispatch({ type: 'go', index, now: Date.now() }), [])

  /** Turn checked responses in `s` into stored attempts, and pay for them. */
  const save = useCallback(
    (s: SessionState, ids: string[], now: number): Outcome | null => {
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
          ...(r.confidence ? { confidence: r.confidence } : {}),
        })
      }
      if (!out.length) return null
      // Score against the history as it was, then add these answers to it.
      const outcome = rewards.award(deck, out, { length: run, counts: s.mode !== 'exam' })
      recordAttempts(out)
      bank(outcome, s.mode === 'exam' ? undefined : ids[0])
      return outcome
    },
    [deck, questionMap, recordAttempts, rewards.award, run, sessionId, bank],
  )

  /** Credits the whole-session part of a finished game, once per session. */
  const settle = useCallback(
    (after: SessionState, awards: Award[]) => {
      const done = `${sessionId}:done`
      const result = tally(after, questionMap)
      const answered = result.correct + result.misses
      if (!answered || recorded.current.has(done)) return
      const last = questionMap.get(currentId(after) ?? '')
      const topic = deck.topics.find((t) => t.id === last?.topicId)
      if (after.mode === 'wager') {
        // Being certain about something you got right earlier today is no gamble, so those chips are not paid.
        const known = new Set(awards.filter((a) => a.kind === 'repeat').map((a) => a.questionId))
        const paid = tally({ ...after, questionIds: after.questionIds.filter((id) => !known.has(id)) }, questionMap)
        bank(rewards.record({ type: 'wager', chips: paid.chips }, topic))
      } else if (after.mode === 'gauntlet') bank(rewards.record({ type: 'gauntlet', deckId: deck.id, score: result.correct }, topic))
      else if (after.mode === 'exam' && answered >= Math.min(5, after.questionIds.length)) bank(rewards.record({ type: 'exam' }, topic))
      else return
      recorded.current.add(done)
    },
    [sessionId, questionMap, deck, bank, rewards.record],
  )

  const { misses, correct: score, chips } = useMemo(() => tally(session, questionMap), [session, questionMap])

  const check = useCallback(
    (confidence?: Confidence) => {
      const now = Date.now()
      if (session.mode === 'gauntlet' && misses >= STRIKES) return
      const action = { type: 'check', now, confidence } as const
      const after = sessionReducer(session, action)
      const id = currentId(session)
      if (after === session || !id) return
      const outcome = save(after, [id], now)
      const award = outcome?.awards[0]
      // Grade first; sound and motion only decorate what is already settled.
      dispatch(action)
      if (award) {
        if (award.correct) sound.correct(award.run)
        else sound.wrong()
        if (outcome?.events.some((e) => e.type === 'goal' || e.type === 'level')) sound.reward()
        else if (award.tierUp) sound.tier()
        if (award.correct) sendInk(award.total, runTier(award.run))
      }
      // The third miss settles a gauntlet there and then, whatever the learner opens next.
      if (session.mode === 'gauntlet' && tally(after, questionMap).misses >= STRIKES) settle(after, [])
    },
    [session, save, misses, questionMap, settle],
  )

  const finish = useCallback(
    (now: number) => {
      const after = sessionReducer(session, { type: 'complete', now })
      // Exam answers are graded together, so they are saved when the exam ends.
      const awards = (session.mode === 'exam' && save(after, session.questionIds, now)?.awards) || ledger.awards
      settle(after, awards)
      dispatch({ type: 'complete', now })
    },
    [session, save, settle, ledger.awards],
  )

  const next = useCallback(() => {
    const now = Date.now()
    if (session.completedAt) return
    const out = session.mode === 'gauntlet' && misses >= STRIKES
    if (out || session.index >= session.questionIds.length - 1) finish(now)
    else dispatch({ type: 'go', index: session.index + 1, now })
  }, [session, misses, finish])

  const prev = useCallback(() => {
    if (session.completedAt) dispatch({ type: 'go', index: session.questionIds.length - 1, now: Date.now() })
    else if (session.index > 0) dispatch({ type: 'go', index: session.index - 1, now: Date.now() })
  }, [session.completedAt, session.index, session.questionIds.length])

  const start = useCallback(
    ({ mode, topicId = 'all', questionIds, focus }: StartOptions) => {
      setTopic(topicId)
      setMode(mode)
      setDraw((d) => ({ nonce: d.nonce + 1, base: `${deck.id}|${topicId}|${mode}`, questionIds, focus }))
    },
    [deck.id, setMode, setTopic],
  )

  const restart = useCallback(() => setDraw((d) => ({ nonce: d.nonce + 1, base: '' })), [])

  const focusQuestion = useCallback(
    (questionId: string) => {
      const q = questionMap.get(questionId)
      if (!q) return
      const index = session.questionIds.indexOf(questionId)
      if (session.mode === 'practice' && !session.completedAt && index >= 0) dispatch({ type: 'go', index, now: Date.now() })
      else start({ mode: 'practice', topicId: q.topicId, focus: questionId })
    },
    [questionMap, session.mode, session.completedAt, session.questionIds, start],
  )

  const value = useMemo<ArenaContextValue>(() => {
    const id = currentId(session)
    return {
      session,
      questions: session.questionIds.map((qid) => questionMap.get(qid)).filter((q): q is Question => Boolean(q)),
      questionMap,
      current: id ? questionMap.get(id) : undefined,
      response: responseFor(session, id),
      run,
      ledger,
      award: ledger.awards.find((a) => a.questionId === id),
      misses,
      score,
      chips,
      select: (option) => dispatch({ type: 'select', option, now: Date.now() }),
      setVisible,
      strike: (option) => dispatch({ type: 'strike', option }),
      check,
      next,
      prev,
      goTo,
      jumpToFirst: () => goTo(0),
      restart,
      start,
      toggleExplanation: (open) => dispatch({ type: 'toggle-explanation', open }),
      focusQuestion,
    }
  }, [session, questionMap, run, ledger, misses, score, chips, setVisible, check, next, prev, goTo, restart, start, focusQuestion])

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>
}

export function useArena() {
  const ctx = useContext(ArenaContext)
  if (!ctx) throw new Error('useArena must be used inside ArenaSessionProvider')
  return ctx
}
