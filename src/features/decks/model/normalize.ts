import {
  MAX_OPTIONS,
  MIN_OPTIONS,
  type Challenge,
  type ContextBlock,
  type Deck,
  type Difficulty,
  type EmblemKind,
  type Question,
  type Topic,
  type TopicAccent,
  type Trap,
  type TrapSeverity,
} from '@/types/deck'

/**
 * Turns loosely shaped input (pasted JSON, parsed Markdown, a deck export or a
 * backup) into a valid `Deck`. Field names are forgiving on purpose:
 *   topic | topicId          a topic id or name; unknown names create the topic
 *   answer                   1-based number, letter (A–F) or the option text
 *   answerIndex              0-based number
 * Problems are reported per item so the import screen can show where they are.
 */

export interface ImportIssue {
  where: string
  message: string
}

export interface NormalizeResult {
  deck: Deck | null
  errors: ImportIssue[]
  warnings: ImportIssue[]
}

export interface NormalizeOptions {
  source: Deck['source']
  /** Keep ids from the input (deck exports, backups). New ids otherwise. */
  keepIds?: boolean
  /** Title to use when the input has none (e.g. the file name). */
  fallbackTitle?: string
  /** Allow a deck with no questions, challenges or traps. */
  allowEmpty?: boolean
  now?: string
}

export const ACCENTS: TopicAccent[] = ['ochre', 'lapis', 'moss', 'rosewood', 'teal']
const EMBLEMS: EmblemKind[] = ['monogram', 'tangent', 'graph', 'cell', 'market', 'distribution']
const DIFFICULTIES: Difficulty[] = ['foundational', 'intermediate', 'advanced']
const SEVERITIES: TrapSeverity[] = ['critical', 'high', 'moderate']
const DEFAULT_TOPIC = 'General'

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const pick = (o: Loose, ...keys: string[]) => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k]
  return undefined
}
const lines = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.map(text).filter(Boolean)
    : typeof v === 'string'
      ? v
          .split('\n')
          .map((l) => l.replace(/^\s*[-*•]\s+/, '').trim())
          .filter(Boolean)
      : []

export function newId(prefix: string) {
  const raw = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)
  return `${prefix}-${raw.replace(/-/g, '').slice(0, 10)}`
}

const TRAILING_SMALL = /\s+(and|or|of|the|a|an|to|in|for|on|with|&|[-–—:,])$/i

/** A shorter label that ends on a whole word and never on "and", "of", etc. */
export function shortenTitle(title: string, max = 22) {
  if (title.length <= max) return title
  // "Organic Chemistry II – Final" → "Organic Chemistry II"
  const lead = title.split(/\s+[–—|:-]\s+|:\s+/)[0]!.trim()
  if (lead !== title && lead.length >= 4 && lead.length <= max + 4) return lead
  const noArticle = title.replace(/^(the|a|an)\s+/i, '')
  if (noArticle.length <= max) return noArticle
  let out = ''
  for (const w of noArticle.split(/\s+/)) {
    if ((out ? out.length + 1 : 0) + w.length > max) break
    out = out ? `${out} ${w}` : w
  }
  while (TRAILING_SMALL.test(out)) out = out.replace(TRAILING_SMALL, '')
  return out || noArticle.slice(0, max)
}

const level = (v: unknown, fallback: Difficulty = 'intermediate'): Difficulty => {
  const t = text(v).toLowerCase()
  if (DIFFICULTIES.includes(t as Difficulty)) return t as Difficulty
  if (/^(easy|basic|beginner|intro|1)$/.test(t)) return 'foundational'
  if (/^(medium|mid|moderate|2)$/.test(t)) return 'intermediate'
  if (/^(hard|difficult|expert|3)$/.test(t)) return 'advanced'
  return fallback
}

const severity = (v: unknown): TrapSeverity => {
  const t = text(v).toLowerCase()
  if (SEVERITIES.includes(t as TrapSeverity)) return t as TrapSeverity
  if (/^(severe|major|very high)$/.test(t)) return 'critical'
  if (/^(low|minor|medium)$/.test(t)) return 'moderate'
  return 'high'
}

function isoDay(v: unknown): string | undefined {
  const t = text(v)
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t)
  if (!m) return undefined
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) || d.getDate() !== Number(m[3]) ? undefined : `${m[1]}-${m[2]}-${m[3]}`
}

/** Resolves an answer given as 0-based index, 1-based number, letter or option text. */
function answerIndexOf(item: Loose, options: string[]): number | null {
  const zero = item.answerIndex
  if (typeof zero === 'number' && Number.isInteger(zero)) return zero >= 0 && zero < options.length ? zero : null
  const raw = pick(item, 'answer', 'correct', 'correctAnswer')
  if (typeof raw === 'number' && Number.isInteger(raw)) return raw >= 1 && raw <= options.length ? raw - 1 : null
  const t = text(raw)
  if (!t) return null
  if (/^[A-Fa-f]$/.test(t)) {
    const i = t.toUpperCase().charCodeAt(0) - 65
    return i < options.length ? i : null
  }
  if (/^\d+$/.test(t)) {
    const n = Number(t)
    return n >= 1 && n <= options.length ? n - 1 : null
  }
  const byText = options.findIndex((o) => o.toLowerCase() === t.toLowerCase())
  return byText >= 0 ? byText : null
}

function contextOf(item: Loose): ContextBlock | undefined {
  const ctx = item.context
  if (isObject(ctx)) {
    if (ctx.kind === 'code' && text(ctx.code)) return { kind: 'code', language: text(ctx.language) || 'text', code: String(ctx.code) }
    if (ctx.kind === 'formula') {
      const ls = lines(ctx.lines)
      if (ls.length) return { kind: 'formula', lines: ls, ...(text(ctx.caption) ? { caption: text(ctx.caption) } : {}) }
    }
  }
  const code = item.code
  if (isObject(code) && text(code.code)) return { kind: 'code', language: text(code.language) || 'text', code: String(code.code) }
  if (typeof code === 'string' && code.trim()) return { kind: 'code', language: text(item.language) || 'text', code }
  const formula = lines(item.formula)
  if (formula.length) return { kind: 'formula', lines: formula }
  return undefined
}

export function normalizeDeck(input: unknown, options: NormalizeOptions): NormalizeResult {
  const errors: ImportIssue[] = []
  const warnings: ImportIssue[] = []
  const now = options.now ?? new Date().toISOString()

  // A bare list is treated as a list of questions.
  const root: Loose = Array.isArray(input) ? { questions: input } : isObject(input) ? input : {}
  if (!Array.isArray(input) && !isObject(input)) {
    errors.push({ where: 'File', message: 'Expected a deck object or a list of questions.' })
    return { deck: null, errors, warnings }
  }

  const usedIds = new Set<string>()
  const idFor = (prefix: string, given: unknown) => {
    const g = text(given)
    if (options.keepIds && g && !usedIds.has(g)) {
      usedIds.add(g)
      return g
    }
    let id = newId(prefix)
    while (usedIds.has(id)) id = newId(prefix)
    usedIds.add(id)
    return id
  }

  /* ---- Topics ---- */
  const topics: Topic[] = []
  const addTopic = (raw: Loose | string, where: string): Topic | null => {
    const o: Loose = typeof raw === 'string' ? { name: raw } : raw
    const name = text(pick(o, 'name', 'title'))
    if (!name) {
      errors.push({ where, message: 'Topic needs a name.' })
      return null
    }
    const accent = ACCENTS.includes(o.accent as TopicAccent) ? (o.accent as TopicAccent) : ACCENTS[topics.length % ACCENTS.length]!
    const topic: Topic = {
      id: idFor('topic', o.id),
      name,
      shortName: text(o.shortName) || shortenTitle(name, 22),
      accent,
      emblem: EMBLEMS.includes(o.emblem as EmblemKind) ? (o.emblem as EmblemKind) : 'monogram',
      ...(text(pick(o, 'discipline', 'subject')) ? { discipline: text(pick(o, 'discipline', 'subject')) } : {}),
      ...(text(pick(o, 'summary', 'description')) ? { summary: text(pick(o, 'summary', 'description')) } : {}),
    }
    topics.push(topic)
    return topic
  }
  if (Array.isArray(root.topics)) root.topics.forEach((t, i) => (isObject(t) || typeof t === 'string' ? addTopic(t, `Topic ${i + 1}`) : null))

  const originalTopicIds = new Map<string, string>()
  if (Array.isArray(root.topics))
    root.topics.forEach((t, i) => {
      if (isObject(t) && text(t.id) && topics[i]) originalTopicIds.set(text(t.id), topics[i]!.id)
    })

  const topicFor = (item: Loose, where: string): string => {
    const ref = text(pick(item, 'topicId', 'topic'))
    if (ref) {
      const mapped = originalTopicIds.get(ref)
      if (mapped) return mapped
      const lower = ref.toLowerCase()
      const found = topics.find((t) => t.id === ref || t.name.toLowerCase() === lower || t.shortName.toLowerCase() === lower)
      if (found) return found.id
      return addTopic(ref, where)!.id
    }
    const general = topics.find((t) => t.name === DEFAULT_TOPIC)
    if (general) return general.id
    return (topics.length === 1 ? topics[0] : addTopic(DEFAULT_TOPIC, where))!.id
  }

  /* ---- Questions ---- */
  const questionIdMap = new Map<string, string>()
  const questions: Question[] = []
  const rawQuestions = Array.isArray(root.questions) ? root.questions : []
  rawQuestions.forEach((raw, i) => {
    const where = `Question ${i + 1}`
    if (!isObject(raw)) return errors.push({ where, message: 'Expected an object with a prompt and options.' })
    const prompt = text(pick(raw, 'prompt', 'question', 'q', 'text', 'stem'))
    const opts = (Array.isArray(pick(raw, 'options', 'choices', 'answers')) ? (pick(raw, 'options', 'choices', 'answers') as unknown[]) : []).map(text)
    const label = prompt ? `${where} (“${prompt.length > 40 ? `${prompt.slice(0, 40)}…` : prompt}”)` : where
    if (!prompt) errors.push({ where: label, message: 'Missing the question text (“prompt”).' })
    if (opts.length < MIN_OPTIONS || opts.length > MAX_OPTIONS) errors.push({ where: label, message: `Needs ${MIN_OPTIONS}–${MAX_OPTIONS} options; found ${opts.length}.` })
    else if (opts.some((o) => !o)) errors.push({ where: label, message: 'One of the options is empty.' })
    const answerIndex = answerIndexOf(raw, opts)
    if (answerIndex === null && opts.length) errors.push({ where: label, message: 'Mark the correct option (“answer”: a letter, a number from 1, or the option text).' })
    if (!prompt || answerIndex === null || opts.length < MIN_OPTIONS || opts.length > MAX_OPTIONS || opts.some((o) => !o)) return
    const id = idFor('q', raw.id)
    if (text(raw.id)) questionIdMap.set(text(raw.id), id)
    const explanation = text(pick(raw, 'explanation', 'why', 'rationale'))
    if (!explanation) warnings.push({ where: label, message: 'No explanation. Learners will only see whether they were right.' })
    const trap = pick(raw, 'trap', 'pitfall')
    const context = contextOf(raw)
    questions.push({
      id,
      topicId: topicFor(raw, label),
      difficulty: level(pick(raw, 'difficulty', 'level')),
      prompt,
      options: opts,
      answerIndex,
      explanation,
      ...(context ? { context } : {}),
      ...(isObject(trap) && text(trap.title) && text(pick(trap, 'note', 'text')) ? { trap: { title: text(trap.title), note: text(pick(trap, 'note', 'text')) } } : {}),
    })
  })

  /* ---- Challenges ---- */
  const challenges: Challenge[] = []
  const rawChallenges = Array.isArray(root.challenges) ? root.challenges : []
  rawChallenges.forEach((raw, i) => {
    const where = `Challenge ${i + 1}`
    if (!isObject(raw)) return errors.push({ where, message: 'Expected an object with a title and prompt.' })
    const title = text(pick(raw, 'title', 'name'))
    const prompt = text(pick(raw, 'prompt', 'description', 'task', 'brief'))
    const label = title ? `${where} (“${title}”)` : where
    if (!title) errors.push({ where: label, message: 'Missing a title.' })
    if (!prompt) errors.push({ where: label, message: 'Missing the task description (“prompt”).' })
    if (!title || !prompt) return
    const starter = typeof raw.starter === 'string' ? raw.starter : ''
    const language = text(pick(raw, 'language', 'lang')).toLowerCase()
    const kind = raw.kind === 'written' || raw.kind === 'code' ? raw.kind : language && language !== 'notes' ? 'code' : starter ? 'code' : 'written'
    const minutes = Number(pick(raw, 'estimatedMinutes', 'minutes', 'time'))
    challenges.push({
      id: idFor('ch', raw.id),
      topicId: topicFor(raw, label),
      title,
      kind,
      difficulty: level(pick(raw, 'difficulty', 'level')),
      estimatedMinutes: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 15,
      prompt,
      requirements: lines(pick(raw, 'requirements', 'criteria')),
      language: kind === 'written' ? 'notes' : language || 'text',
      starter,
      hints: lines(raw.hints ?? raw.hint),
      solution: typeof pick(raw, 'solution', 'answer', 'modelAnswer') === 'string' ? String(pick(raw, 'solution', 'answer', 'modelAnswer')) : '',
      expected: text(pick(raw, 'expected', 'expectedOutput', 'output')),
    })
  })

  /* ---- Traps ---- */
  const traps: Trap[] = []
  const rawTraps = Array.isArray(root.traps) ? root.traps : []
  rawTraps.forEach((raw, i) => {
    const where = `Trap ${i + 1}`
    if (!isObject(raw)) return errors.push({ where, message: 'Expected an object with a misconception and correction.' })
    const title = text(pick(raw, 'title', 'name'))
    const misconception = text(pick(raw, 'misconception', 'wrong', 'myth'))
    const correction = text(pick(raw, 'correction', 'right', 'truth', 'fix'))
    const label = title ? `${where} (“${title}”)` : where
    if (!title) errors.push({ where: label, message: 'Missing a title.' })
    if (!misconception) errors.push({ where: label, message: 'Missing the misconception.' })
    if (!correction) errors.push({ where: label, message: 'Missing the correction.' })
    if (!title || !misconception || !correction) return
    const related = text(raw.relatedQuestionId)
    traps.push({
      id: idFor('trap', raw.id),
      topicId: topicFor(raw, label),
      title,
      severity: severity(raw.severity),
      misconception,
      correction,
      explanation: text(pick(raw, 'explanation', 'why', 'note')),
      ...(related && questionIdMap.has(related) ? { relatedQuestionId: questionIdMap.get(related)! } : {}),
    })
  })

  /* ---- Deck ---- */
  const title = text(pick(root, 'title', 'name')) || options.fallbackTitle?.trim() || ''
  if (!title) errors.push({ where: 'Deck', message: 'Give the deck a title (a “# Title” line, or "title" in JSON).' })
  if (!options.allowEmpty && !questions.length && !challenges.length && !traps.length && !errors.length) {
    errors.push({ where: 'Deck', message: 'No questions, challenges or traps were found.' })
  }
  const examRaw = pick(root, 'examDate', 'exam', 'date')
  const examDate = isoDay(examRaw)
  if (examRaw !== undefined && text(examRaw) && !examDate) warnings.push({ where: 'Deck', message: `Exam date “${text(examRaw)}” was ignored. Use the form 2027-05-30.` })
  let target = Number(pick(root, 'targetAccuracy', 'target'))
  if (Number.isFinite(target) && target > 1) target = target / 100
  const pace = Number(root.targetPaceSec)

  // Drop topics nothing refers to only when they were created implicitly.
  const deck: Deck = {
    id: idFor('deck', root.id),
    title,
    shortTitle: text(root.shortTitle) || shortenTitle(title),
    description: text(root.description),
    ...(examDate ? { examDate } : {}),
    source: options.source,
    ...(Number.isFinite(target) && target > 0 && target <= 1 ? { targetAccuracy: target } : {}),
    ...(Number.isFinite(pace) && pace > 0 ? { targetPaceSec: Math.round(pace) } : {}),
    createdAt: options.keepIds && text(root.createdAt) ? text(root.createdAt) : now,
    updatedAt: now,
    topics,
    questions,
    challenges,
    traps,
  }
  if (!deck.topics.length) deck.topics.push({ id: idFor('topic', null), name: DEFAULT_TOPIC, shortName: DEFAULT_TOPIC, accent: ACCENTS[0]!, emblem: 'monogram' })

  return { deck: errors.length ? null : deck, errors, warnings }
}

/**
 * Adds the content of `incoming` to `base`. Topics with the same name merge;
 * everything else gets fresh ids so nothing in `base` is overwritten.
 */
export function mergeDecks(base: Deck, incoming: Deck): { deck: Deck; added: { questions: number; challenges: number; traps: number; topics: number } } {
  const topics = [...base.topics]
  const topicMap = new Map<string, string>()
  for (const t of incoming.topics) {
    const match = topics.find((x) => x.name.toLowerCase() === t.name.toLowerCase())
    if (match) topicMap.set(t.id, match.id)
    else {
      const id = newId('topic')
      topics.push({ ...t, id, accent: ACCENTS[topics.length % ACCENTS.length]! })
      topicMap.set(t.id, id)
    }
  }
  const qMap = new Map<string, string>()
  const questions = incoming.questions.map((q) => {
    const id = newId('q')
    qMap.set(q.id, id)
    return { ...q, id, topicId: topicMap.get(q.topicId) ?? q.topicId }
  })
  const challenges = incoming.challenges.map((c) => ({ ...c, id: newId('ch'), topicId: topicMap.get(c.topicId) ?? c.topicId }))
  const traps = incoming.traps.map((t) => {
    const related = t.relatedQuestionId ? qMap.get(t.relatedQuestionId) : undefined
    const { relatedQuestionId: _r, ...rest } = t
    return { ...rest, id: newId('trap'), topicId: topicMap.get(t.topicId) ?? t.topicId, ...(related ? { relatedQuestionId: related } : {}) }
  })
  // Unused placeholder topic from an import with no topics.
  const used = new Set([...questions, ...challenges, ...traps].map((x) => x.topicId))
  const finalTopics = topics.filter((t, i) => i < base.topics.length || used.has(t.id))
  return {
    deck: {
      ...base,
      topics: finalTopics,
      questions: [...base.questions, ...questions],
      challenges: [...base.challenges, ...challenges],
      traps: [...base.traps, ...traps],
      updatedAt: new Date().toISOString(),
    },
    added: { questions: questions.length, challenges: challenges.length, traps: traps.length, topics: finalTopics.length - base.topics.length },
  }
}

/** A deck as a portable JSON document (ids kept so re-imports round-trip). */
export function deckToJson(deck: Deck) {
  return JSON.stringify(deck, null, 2)
}
