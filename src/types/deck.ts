/**
 * Domain types shared by every feature.
 * The demo deck and the future production deck pipeline both produce `Deck`,
 * so views never depend on where content came from.
 */

export type TopicAccent = 'ochre' | 'lapis' | 'moss' | 'rosewood' | 'teal'
export type EmblemKind = 'tangent' | 'graph' | 'cell' | 'market' | 'distribution'
export type Difficulty = 'foundational' | 'intermediate' | 'advanced'
export type OptionIndex = 0 | 1 | 2 | 3

export interface Topic {
  id: string
  name: string
  shortName: string
  discipline: string
  accent: TopicAccent
  emblem: EmblemKind
  summary: string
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
  options: readonly [string, string, string, string]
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
  source: 'demo' | 'imported'
  topics: Topic[]
  questions: Question[]
  challenges: Challenge[]
  traps: Trap[]
}

export type StudyMode = 'practice' | 'exam' | 'review'
export type TopicFilter = 'all' | (string & {})
