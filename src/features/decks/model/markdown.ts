/**
 * Markdown deck format. Forgiving by design; see MARKDOWN_TEMPLATE for the
 * full shape. Produces the loose object that `normalizeDeck` validates.
 *
 *   # Deck title                     → deck
 *   Exam: 2027-05-30                 → deck field (before the first topic)
 *   ## Topic name                    → topic; text under it is its summary
 *   ### Question text?               → question (also "Q: …" lines)
 *   - [x] correct / - [ ] wrong      → options (or "A) …" with "Answer: B")
 *   Explanation: … or "> …"          → explanation
 *   ### Challenge: Title             → challenge; fenced code after
 *                                      "Starter:" / "Solution:" fills those
 *   ### Trap: Title                  → trap with Misconception / Correction lines
 */

type Block =
  | { type: 'question'; topic?: string; prompt: string[]; options: { text: string; correct: boolean }[]; fields: Record<string, string> ; code?: { language: string; code: string } }
  | { type: 'challenge'; topic?: string; title: string; prompt: string[]; requirements: string[]; hints: string[]; fields: Record<string, string>; starter?: string; solution?: string }
  | { type: 'trap'; topic?: string; title: string; body: string[]; fields: Record<string, string> }

const LABELS: Record<string, string> = {
  exam: 'exam', 'exam date': 'exam', date: 'exam', description: 'description', target: 'target',
  answer: 'answer', 'correct answer': 'answer', correct: 'answer',
  explanation: 'explanation', why: 'explanation', rationale: 'explanation', because: 'explanation',
  difficulty: 'difficulty', level: 'difficulty',
  trap: 'trap', pitfall: 'trap',
  topic: 'topic',
  language: 'language', lang: 'language',
  minutes: 'minutes', time: 'minutes',
  hint: 'hint', requirement: 'requirement', criteria: 'requirement',
  expected: 'expected', 'expected output': 'expected', output: 'expected',
  starter: 'starter', solution: 'solution', 'model answer': 'solution',
  misconception: 'misconception', wrong: 'misconception', myth: 'misconception',
  correction: 'correction', right: 'correction', truth: 'correction',
  severity: 'severity', kind: 'kind', type: 'kind',
  summary: 'summary', discipline: 'discipline', subject: 'discipline',
  formula: 'formula',
}
/** Fields whose text may continue on the following lines. */
const MULTILINE = new Set(['explanation', 'misconception', 'correction', 'description', 'expected', 'summary'])

const OPTION_CHECK = /^\s*[-*+]\s+\[( |x|X|✓)\]\s+(.*)$/
const OPTION_LETTER = /^\s*\(?([A-Fa-f])[.)]\s+(.*)$/
const BULLET = /^\s*[-*+]\s+(.*)$/
const CORRECT_MARK = /\s*(\((correct|answer|right)\)|\[(correct|answer)\]|✓|✔|\*\*correct\*\*)\s*$/i
const LABEL = /^([A-Za-z][A-Za-z ]{0,18}):\s*(.*)$/
const FENCE = /^\s*(```|~~~)\s*([\w+#.-]*)\s*$/
const QUESTION_LINE = /^(?:Q|Question)\s*\d*\s*[:.)]\s+(.+)$/i

export function parseMarkdownDeck(source: string): Record<string, unknown> {
  const deck: Record<string, unknown> = {}
  const description: string[] = []
  const topics: { name: string; summary: string[]; fields: Record<string, string> }[] = []
  const questions: Record<string, unknown>[] = []
  const challenges: Record<string, unknown>[] = []
  const traps: Record<string, unknown>[] = []

  let topic: (typeof topics)[number] | null = null
  let block = null as Block | null
  let lastField: { target: Record<string, string>; key: string } | null = null
  let fence: { marker: string; language: string; label: string | null; lines: string[] } | null = null
  let pendingFenceLabel: string | null = null

  const flush = () => {
    if (!block) return
    const topicName = block.fields.topic || block.topic
    if (block.type === 'question') {
      const prompt = block.prompt.join(' ').replace(/\s+/g, ' ').trim()
      const markedIndex = block.options.findIndex((o) => o.correct)
      const q: Record<string, unknown> = {
        prompt,
        options: block.options.map((o) => o.text),
        topic: topicName,
        explanation: block.fields.explanation,
        difficulty: block.fields.difficulty,
      }
      if (block.fields.answer) q.answer = block.fields.answer.replace(/^option\s+/i, '').replace(/[.)]$/, '')
      else if (markedIndex >= 0) q.answerIndex = markedIndex
      if (block.code) q.code = block.code
      if (block.fields.formula) q.formula = block.fields.formula.split(/\s*;\s*|\n/)
      if (block.fields.trap) {
        const [title, ...rest] = block.fields.trap.split(/\s+[|—–-]\s+/)
        if (title && rest.length) q.trap = { title, note: rest.join(' – ') }
      }
      questions.push(q)
    } else if (block.type === 'challenge') {
      challenges.push({
        title: block.title,
        topic: topicName,
        prompt: block.prompt.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
        requirements: block.requirements,
        hints: block.hints,
        language: block.fields.language,
        kind: block.fields.kind,
        minutes: block.fields.minutes?.replace(/[^\d.]/g, ''),
        difficulty: block.fields.difficulty,
        expected: block.fields.expected,
        starter: block.starter,
        solution: block.solution ?? block.fields.solution,
      })
    } else {
      traps.push({
        title: block.title,
        topic: topicName,
        misconception: block.fields.misconception,
        correction: block.fields.correction,
        explanation: [block.fields.explanation, block.body.join(' ')].filter(Boolean).join(' ').trim(),
        severity: block.fields.severity,
      })
    }
    block = null
  }

  const startBlock = (heading: string) => {
    flush()
    lastField = null
    const t = topic?.name
    const challenge = /^(challenge|exercise|problem|task)\s*[:.\-–—]\s*(.+)$/i.exec(heading)
    const trap = /^(trap|pitfall|misconception|mistake)\s*[:.\-–—]\s*(.+)$/i.exec(heading)
    if (challenge) block = { type: 'challenge', topic: t, title: challenge[2]!.trim(), prompt: [], requirements: [], hints: [], fields: {} }
    else if (trap) block = { type: 'trap', topic: t, title: trap[2]!.trim(), body: [], fields: {} }
    else {
      const q = QUESTION_LINE.exec(heading)
      block = { type: 'question', topic: t, prompt: [q ? q[1]! : heading], options: [], fields: {} }
    }
  }

  for (const rawLine of source.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.replace(/\s+$/, '')

    // Fenced code
    if (fence) {
      if (line.trim().startsWith(fence.marker)) {
        const code = fence.lines.join('\n')
        const b = block as Block | null
        if (b?.type === 'challenge') {
          const label = fence.label ?? (b.starter === undefined ? 'starter' : 'solution')
          if (label === 'solution') b.solution = code
          else b.starter = code
          if (fence.language && !b.fields.language) b.fields.language = fence.language
        } else if (b?.type === 'question') {
          b.code = { language: fence.language || 'text', code }
        }
        fence = null
      } else fence.lines.push(rawLine)
      continue
    }
    const fenceOpen = FENCE.exec(line)
    if (fenceOpen) {
      fence = { marker: fenceOpen[1]!, language: fenceOpen[2] ?? '', label: pendingFenceLabel, lines: [] }
      pendingFenceLabel = null
      lastField = null
      continue
    }

    if (!line.trim()) {
      lastField = null
      if (block?.type === 'challenge' && block.prompt.length && block.prompt.at(-1) !== '') block.prompt.push('')
      continue
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      const depth = heading[1]!.length
      const title = heading[2]!.trim()
      if (depth === 1 && !deck.title) {
        flush()
        deck.title = title
      } else if (depth <= 2) {
        flush()
        topic = { name: title.replace(/^topic\s*[:.\-–—]\s*/i, ''), summary: [], fields: {} }
        topics.push(topic)
      } else startBlock(title)
      lastField = null
      continue
    }

    const qLine = QUESTION_LINE.exec(line)
    if (qLine && (!block || block.type !== 'question' || block.options.length)) {
      startBlock(line)
      continue
    }

    // Options and bullets
    if (block?.type === 'question') {
      const check = OPTION_CHECK.exec(line)
      const letter = check ? null : OPTION_LETTER.exec(line)
      const bullet = check || letter ? null : BULLET.exec(line)
      const optionText = check?.[2] ?? letter?.[2] ?? bullet?.[1]
      if (optionText !== undefined) {
        const marked = CORRECT_MARK.test(optionText)
        block.options.push({ text: optionText.replace(CORRECT_MARK, '').replace(/^\*\*(.*)\*\*$/, '$1').trim(), correct: (check ? check[1] !== ' ' : false) || marked })
        lastField = null
        continue
      }
    }
    if (block?.type === 'challenge') {
      const bullet = BULLET.exec(line)
      if (bullet && !lastField) {
        block.requirements.push(bullet[1]!.trim())
        continue
      }
    }

    // Quote lines are explanations
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote && block && block.type !== 'challenge') {
      block.fields.explanation = [block.fields.explanation, quote[1]].filter(Boolean).join(' ')
      continue
    }

    // Labelled fields
    const label = LABEL.exec(line)
    const key = label ? LABELS[label[1]!.trim().toLowerCase()] : undefined
    if (label && key) {
      const value = label[2]!.trim()
      if (!block) {
        if (topic) {
          if (key === 'summary' || key === 'description') topic.summary.push(value)
          else topic.fields[key] = value
          lastField = key === 'summary' || key === 'description' ? { target: topic.fields, key: 'summary' } : null
          if (key === 'summary' || key === 'description') topic.fields.summary = topic.summary.join(' ')
        } else {
          deck[key === 'exam' ? 'examDate' : key === 'target' ? 'targetAccuracy' : key] = key === 'target' ? value.replace('%', '') : value
          if (key === 'description') description.push(value)
        }
        continue
      }
      if (block.type === 'challenge' && (key === 'starter' || key === 'solution') && !value) {
        pendingFenceLabel = key
        continue
      }
      if (block.type === 'challenge' && key === 'hint') block.hints.push(value)
      else if (block.type === 'challenge' && key === 'requirement') block.requirements.push(value)
      else {
        block.fields[key] = value
        lastField = MULTILINE.has(key) ? { target: block.fields, key } : null
      }
      continue
    }

    // Continuation of a multi-line field
    if (lastField) {
      const lf: { target: Record<string, string>; key: string } = lastField
      lf.target[lf.key] = `${lf.target[lf.key] ?? ''}${lf.key === 'expected' ? '\n' : ' '}${line.trim()}`.trim()
      continue
    }

    // Plain text
    if (block?.type === 'question') {
      if (!block.options.length) block.prompt.push(line.trim())
      else block.fields.explanation = [block.fields.explanation, line.trim()].filter(Boolean).join(' ')
    } else if (block?.type === 'challenge') block.prompt.push(line.trim())
    else if (block?.type === 'trap') block.body.push(line.trim())
    else if (topic) topic.summary.push(line.trim())
    else description.push(line.trim())
  }
  flush()

  if (description.length && !deck.description) deck.description = description.join(' ')
  else if (description.length) deck.description = description.join(' ')
  deck.topics = topics.map((t) => ({ name: t.name, summary: t.summary.join(' ') || t.fields.summary, discipline: t.fields.discipline }))
  deck.questions = questions
  deck.challenges = challenges
  deck.traps = traps
  return deck
}

/** Guesses the format of pasted text. */
export function detectFormat(source: string): 'json' | 'markdown' {
  const t = source.trimStart()
  return t.startsWith('{') || t.startsWith('[') ? 'json' : 'markdown'
}

export const MARKDOWN_TEMPLATE = `# Course name – final exam
Exam: 2027-05-30
One line about what this deck covers.

## First topic
A sentence describing the topic (optional).

### Write the first question here?
- [ ] A wrong option
- [x] The correct option
- [ ] Another wrong option
- [ ] A fourth option (2 to 6 options are allowed)
Explanation: Why the correct option is right.
Difficulty: foundational

### True or false: questions can have just two options.
- [x] True
- [ ] False
> Lines starting with ">" also count as the explanation.

Q: You can also start a question with "Q:" and letter the options.
A) First option
B) Second option
C) Third option
Answer: B
Explanation: The answer can be a letter, a number from 1, or the option text.

## Second topic

### Challenge: A longer task to work through
Language: python
Minutes: 20
Describe the task here. Bullet points become requirements:
- First thing a good answer does
- Second thing a good answer does
Hint: A nudge in the right direction.
Starter:
\`\`\`python
def solve(data):
    pass
\`\`\`
Solution:
\`\`\`python
def solve(data):
    return sorted(data)
\`\`\`
Expected: What a correct answer produces.

### Trap: A common mistake
Severity: high
Misconception: What people often wrongly believe.
Correction: What is actually true.
Why: A short explanation that makes the difference stick.
`

export const JSON_TEMPLATE = JSON.stringify(
  {
    title: 'Course name – final exam',
    examDate: '2027-05-30',
    description: 'One line about what this deck covers.',
    topics: [{ name: 'First topic' }, { name: 'Second topic' }],
    questions: [
      {
        topic: 'First topic',
        prompt: 'Write the first question here?',
        options: ['A wrong option', 'The correct option', 'Another wrong option'],
        answer: 'B',
        explanation: 'Why the correct option is right.',
        difficulty: 'foundational',
      },
    ],
    challenges: [
      {
        topic: 'Second topic',
        title: 'A longer task to work through',
        prompt: 'Describe the task here.',
        requirements: ['First thing a good answer does'],
        hints: ['A nudge in the right direction.'],
        language: 'python',
        starter: 'def solve(data):\n    pass',
        solution: 'def solve(data):\n    return sorted(data)',
        expected: 'What a correct answer produces.',
        minutes: 20,
      },
    ],
    traps: [
      {
        topic: 'Second topic',
        title: 'A common mistake',
        severity: 'high',
        misconception: 'What people often wrongly believe.',
        correction: 'What is actually true.',
        explanation: 'A short explanation that makes the difference stick.',
      },
    ],
  },
  null,
  2,
)
