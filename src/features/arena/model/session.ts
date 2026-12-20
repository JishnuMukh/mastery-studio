import type { OptionIndex, Question, StudyMode } from '@/types/deck'

/**
 * Pure session logic for the Practice Arena. No React, no DOM:
 * the future scoring/persistence engine can reuse or replace it.
 */
export interface QuestionResponse {
  selected: OptionIndex | null
  checked: boolean
  elapsedMs: number
}

export interface SessionState {
  key: string
  mode: StudyMode
  questionIds: string[]
  index: number
  responses: Record<string, QuestionResponse>
  /** When the current question's clock started; null while paused. */
  runningSince: number | null
  startedAt: number
  completedAt: number | null
  explanationOpen: boolean
}

export type SessionAction =
  | { type: 'reset'; key: string; mode: StudyMode; questionIds: string[]; startIndex?: number; now: number }
  | { type: 'select'; option: OptionIndex; now: number }
  | { type: 'check'; now: number }
  | { type: 'go'; index: number; now: number }
  | { type: 'complete'; now: number }
  | { type: 'toggle-explanation'; open?: boolean }

const blank: QuestionResponse = { selected: null, checked: false, elapsedMs: 0 }

export function createSession(key: string, mode: StudyMode, questionIds: string[], now: number, startIndex = 0): SessionState {
  return {
    key,
    mode,
    questionIds,
    index: Math.min(Math.max(startIndex, 0), Math.max(questionIds.length - 1, 0)),
    responses: {},
    runningSince: questionIds.length ? now : null,
    startedAt: now,
    completedAt: null,
    explanationOpen: true,
  }
}

export const responseFor = (s: SessionState, id: string | undefined) => (id ? (s.responses[id] ?? blank) : blank)
export const currentId = (s: SessionState) => s.questionIds[s.index]

/** Stop the current question's clock and bank the elapsed time. */
function pause(s: SessionState, now: number): SessionState {
  const id = currentId(s)
  if (!id || s.runningSince === null) return s
  const r = responseFor(s, id)
  return { ...s, runningSince: null, responses: { ...s.responses, [id]: { ...r, elapsedMs: r.elapsedMs + (now - s.runningSince) } } }
}

export function sessionReducer(s: SessionState, a: SessionAction): SessionState {
  switch (a.type) {
    case 'reset':
      return createSession(a.key, a.mode, a.questionIds, a.now, a.startIndex)
    case 'select': {
      const id = currentId(s)
      if (!id || s.completedAt) return s
      const r = responseFor(s, id)
      if (r.checked) return s
      return { ...s, responses: { ...s.responses, [id]: { ...r, selected: a.option } } }
    }
    case 'check': {
      const id = currentId(s)
      if (!id || s.mode === 'exam') return s
      const r = responseFor(s, id)
      if (r.selected === null || r.checked) return s
      const paused = pause(s, a.now)
      return { ...paused, explanationOpen: true, responses: { ...paused.responses, [id]: { ...responseFor(paused, id), checked: true } } }
    }
    case 'go': {
      if (a.index === s.index && !s.completedAt) return s
      if (a.index < 0 || a.index >= s.questionIds.length) return s
      const paused = pause(s, a.now)
      const target = responseFor(paused, paused.questionIds[a.index])
      return { ...paused, index: a.index, completedAt: null, runningSince: target.checked ? null : a.now }
    }
    case 'complete': {
      const paused = pause(s, a.now)
      // Exam answers are revealed together once the session ends.
      const responses =
        s.mode === 'exam'
          ? Object.fromEntries(Object.entries(paused.responses).map(([k, r]) => [k, { ...r, checked: r.selected !== null }]))
          : paused.responses
      return { ...paused, responses, completedAt: a.now }
    }
    case 'toggle-explanation':
      return { ...s, explanationOpen: a.open ?? !s.explanationOpen }
  }
}

export interface SessionSummary {
  total: number
  answered: number
  correct: number
  accuracy: number
  totalMs: number
}

export function summarize(s: SessionState, questions: Map<string, Question>, now: number): SessionSummary {
  let answered = 0
  let correct = 0
  let totalMs = 0
  s.questionIds.forEach((id, i) => {
    const r = responseFor(s, id)
    totalMs += r.elapsedMs + (i === s.index && s.runningSince !== null ? now - s.runningSince : 0)
    if (!r.checked || r.selected === null) return
    answered++
    if (questions.get(id)?.answerIndex === r.selected) correct++
  })
  return { total: s.questionIds.length, answered, correct, accuracy: answered ? correct / answered : 0, totalMs }
}

export type QuestionMark = 'unanswered' | 'selected' | 'correct' | 'incorrect'

export function markFor(r: QuestionResponse, q: Question | undefined): QuestionMark {
  if (r.selected === null) return 'unanswered'
  if (!r.checked || !q) return 'selected'
  return r.selected === q.answerIndex ? 'correct' : 'incorrect'
}
