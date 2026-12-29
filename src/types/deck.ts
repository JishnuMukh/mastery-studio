/**
 * Domain types shared by every feature. Decks are created in the app or
 * imported from JSON/Markdown; both paths normalise into `Deck`.
 */

export type TopicAccent = 'ochre' | 'lapis' | 'moss' | 'rosewood' | 'teal'
export type EmblemKind = 'monogram' | 'tangent' | 'graph' | 'cell' | 'market' | 'distribution'
export type Difficulty = 'foundational' | 'intermediate' | 'advanced'
/** Zero-based option position. Questions have 2–6 options. */
export type OptionIndex = number
export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 6

export interface Topic {
  id: string
  name: string
  shortName: string
  /** Optional subject label shown above questions, e.g. "Mathematics". */
  discipline?: string
  accent: TopicAccent
  emblem: EmblemKind
  summary?: string
}

export type ContextBlock =
  | { kind: 'formula'; lines: string[]; caption?: string }
  | { kind: 'code'; language: string; code: string }

export interface TrapNote {
  title: string
  note: string
}

export interface Question {
  id: string
  topicId: string
  difficulty: Difficulty
  prompt: string
  context?: ContextBlock
  options: string[]
  answerIndex: OptionIndex
  explanation: string
  trap?: TrapNote
}

export type ChallengeKind = 'code' | 'written'

export interface Challenge {
  id: string
  topicId: string
  title: string
  kind: ChallengeKind
  difficulty: Difficulty
  estimatedMinutes: number
  prompt: string
  requirements: string[]
  language: string
  starter: string
  hints: string[]
  solution: string
  expected: string
}

export type TrapSeverity = 'critical' | 'high' | 'moderate'

export interface Trap {
  id: string
  topicId: string
  title: string
  severity: TrapSeverity
  misconception: string
  correction: string
  explanation: string
  relatedQuestionId?: string
}

export interface Deck {
  id: string
  title: string
  shortTitle: string
  description: string
  /** ISO date of the exam this deck prepares for, if any. */
  examDate?: string
  source: 'created' | 'imported'
  /** Accuracy goal shown on Mastery Radar (0–1). Defaults to 0.8. */
  targetAccuracy?: number
  /** Seconds-per-question goal. Defaults to 75. */
  targetPaceSec?: number
  createdAt: string
  updatedAt: string
  topics: Topic[]
  questions: Question[]
  challenges: Challenge[]
  traps: Trap[]
}

export const STUDY_MODES = ['daily', 'practice', 'exam', 'review', 'slips', 'wager', 'gauntlet'] as const
export type StudyMode = (typeof STUDY_MODES)[number]
export const isStudyMode = (v: unknown): v is StudyMode => STUDY_MODES.includes(v as StudyMode)
export type TopicFilter = 'all' | (string & {})
