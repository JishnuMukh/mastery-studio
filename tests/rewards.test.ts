import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayKey, shiftDay } from '@/lib/day'
import { levelFor, levelStart, runAfterMiss, scoreAnswer } from '@/features/rewards/model/ink'
import { buildDailySet, buildGauntlet, buildMemory, comingTomorrow, interleave, stateOf } from '@/features/rewards/model/memory'
import { pickQuests, questProgress } from '@/features/rewards/model/quests'
import { drawSeal, rollSeal, SEALS, type EarnedSeal } from '@/features/rewards/model/seals'
import { applyActivity, applyAnswers, changeGoal, emptyDay, emptyRewards, pressSeal, readRewards, seedFromHistory, spendRestDays, streakOf, type RewardsState } from '@/features/rewards/model/state'
import type { Deck } from '@/types/deck'
import type { Attempt } from '@/types/progress'

const DAY = 86_400_000
const T0 = new Date(2027, 2, 1, 15).getTime()
const deck: Deck = {
  id: 'd', title: 'Deck', shortTitle: 'Deck', description: '', source: 'created', createdAt: '', updatedAt: '',
  topics: ['a', 'b', 'c'].map((id) => ({ id, name: id, shortName: id, accent: 'lapis' as const, emblem: 'monogram' as const })),
  questions: Array.from({ length: 24 }, (_, i) => ({ id: `q${i}`, topicId: 'abc'[i % 3]!, difficulty: (['foundational', 'intermediate', 'advanced'] as const)[Math.floor(i / 8)]!, prompt: `Q${i}`, options: ['x', 'y'], answerIndex: 0, explanation: '' })),
  challenges: [], traps: [],
}
const at = (q: string, correct: boolean, when: number, elapsedMs = 8000): Attempt => ({ deckId: 'd', questionId: q, topicId: deck.questions.find((x) => x.id === q)!.topicId, selected: correct ? 0 : 1, correct, elapsedMs, at: when, sessionId: `s${when}`, mode: 'practice' })

/** Plays answers one at a time, the way the arena does. */
function play(state: RewardsState, history: Attempt[], next: Attempt[], run = 0) {
  const events = []
  const awards = []
  for (const a of next) {
    const answeredToday = new Set(history.filter((h) => dayKey(h.at) === dayKey(a.at)).map((h) => `${h.deckId}:${h.questionId}`))
    const out = applyAnswers(state, { attempts: [a], deck, memory: buildMemory(deck, history), answeredToday, run, runs: true, now: a.at })
    state = out.state
    run = out.run
    events.push(...out.events)
    awards.push(...out.awards)
    history = [...history, a]
  }
  return { state, history, events, awards, run }
}

test('memory: spaced answers advance, same-day repeats do not', () => {
  const m1 = buildMemory(deck, [at('q0', true, T0)]).get('q0')!
  assert.equal(m1.step, 1)
  assert.equal(m1.dueDay, shiftDay(dayKey(T0), 1))
  assert.equal(buildMemory(deck, [at('q0', true, T0), at('q0', true, T0 + 1000)]).get('q0')!.step, 1)
  const m3 = buildMemory(deck, [at('q0', true, T0), at('q0', true, T0 + DAY), at('q0', true, T0 + 4 * DAY)]).get('q0')!
  assert.equal(m3.step, 3)
  assert.equal(stateOf(m3), 'solid')
  assert.equal(buildMemory(deck, [at('q0', true, T0), at('q0', false, T0 + DAY)]).get('q0')!.step, 0)
})

test('memory: reviews are pulled in before the exam', () => {
  const soon = { id: 'd', examDate: shiftDay(dayKey(T0), 4) }
  const history = [at('q0', true, T0 - 4 * DAY), at('q0', true, T0 - 3 * DAY), at('q0', true, T0)]
  assert.equal(buildMemory(soon, history).get('q0')!.dueDay, shiftDay(dayKey(T0), 3))
})

test('ink: remembering pays more than repeating', () => {
  const memory = (h: Attempt[]) => buildMemory(deck, h).get('q0')
  const score = (h: Attempt[], a: Attempt) => scoreAnswer({ attempt: a, difficulty: 'foundational', before: memory(h), run: 0, runs: true })
  assert.deepEqual([score([], at('q0', true, T0)).kind, score([], at('q0', true, T0)).total], ['new', 10])
  const once = [at('q0', true, T0)]
  assert.deepEqual([score(once, at('q0', true, T0 + 9e5)).kind, score(once, at('q0', true, T0 + 9e5)).total], ['repeat', 2])
  assert.equal(score(once, at('q0', true, T0 + DAY)).kind, 'remembered')
  const missed = [at('q0', false, T0)]
  assert.equal(score(missed, at('q0', true, T0 + 9e5)).kind, 'won-back')
  assert.equal(score(missed, at('q0', true, T0 + DAY)).kind, 'fixed')
  assert.equal(score(missed, at('q0', false, T0 + 9e5)).total, 0)
  assert.equal(score([], at('q0', true, T0, 300)).kind, 'repeat')
})

test('ink: a nemesis falls on the second spaced right answer, once', () => {
  let h = [0, 1, 2].map((d) => at('q0', false, T0 + d * DAY))
  assert.equal(buildMemory(deck, h).get('q0')!.nemesis, true)
  const kinds: string[] = []
  for (const d of [3, 4, 7]) {
    const a = at('q0', true, T0 + d * DAY)
    kinds.push(scoreAnswer({ attempt: a, difficulty: 'foundational', before: buildMemory(deck, h).get('q0'), run: 0, runs: true }).kind)
    h = [...h, a]
  }
  assert.deepEqual(kinds, ['fixed', 'nemesis', 'remembered'])
})

test('runs: tiers multiply, a miss drops one tier', () => {
  assert.deepEqual([12, 10, 7, 6, 4, 3, 2, 0].map(runAfterMiss), [6, 6, 3, 3, 0, 0, 0, 0])
  const { awards, run } = play(emptyRewards, [], deck.questions.slice(0, 7).map((q, i) => at(q.id, true, T0 + i * 1000)))
  assert.deepEqual(awards.map((a) => a.multiplier), [1, 1, 1.2, 1.2, 1.2, 1.5, 1.5])
  assert.equal(run, 7)
})

test('levels: curve is consistent', () => {
  assert.deepEqual([1, 2, 3, 10].map(levelStart), [0, 100, 240, 2340])
  assert.equal(levelFor(99).level, 1)
  assert.equal(levelFor(100).level, 2)
  assert.equal(levelFor(2340).level, 10)
})

test('a day: streak at 5, goal at 10, once each', () => {
  const { state, events } = play(emptyRewards, [], deck.questions.slice(0, 14).map((q, i) => at(q.id, true, T0 + i * 1000)))
  assert.equal(events.filter((e) => e.type === 'streak').length, 1)
  assert.equal(events.filter((e) => e.type === 'goal').length, 1)
  assert.equal(state.days[dayKey(T0)]!.answers, 14)
  assert.equal(state.ink, state.days[dayKey(T0)]!.ink)
  assert.equal(state.pending.filter((p) => p.reason === 'goal').length, 1)
  assert.equal(streakOf(state, T0).streak, 1)
})

test('hammering one question earns almost nothing', () => {
  const { state } = play(emptyRewards, [], Array.from({ length: 30 }, (_, i) => at('q0', true, T0 + i * 1000)))
  assert.equal(state.days[dayKey(T0)]!.answers, 1)
  assert.equal(state.days[dayKey(T0)]!.goalMet, false)
  assert.ok(state.ink < 100, `ink ${state.ink}`)
})

test('streak: rest days cover short gaps only', () => {
  const base: RewardsState = { ...emptyRewards, days: Object.fromEntries([5, 4, 3].map((d) => [dayKey(T0 - d * DAY), { ...emptyDay(), counted: true }])), restDays: 2 }
  const covered = spendRestDays(base, T0)
  assert.equal(covered.used, 2)
  assert.equal(streakOf(covered.state, T0).streak, 3)
  assert.equal(spendRestDays({ ...base, restDays: 1 }, T0).used, 0)
  assert.equal(streakOf({ ...base, restDays: 1 }, T0).streak, 0)
})

test('streak: every seventh day earns a rest day, up to two', () => {
  let state = emptyRewards
  let history: Attempt[] = []
  for (let d = 0; d < 15; d++) ({ state, history } = play(state, history, deck.questions.slice(0, 5).map((q, i) => at(q.id, true, T0 + d * DAY + i * 1000))))
  assert.equal(streakOf(state, T0 + 14 * DAY).streak, 15)
  assert.equal(state.restDays, 2)
  assert.equal(state.pending.filter((p) => p.reason === 'streak').length, 2)
})

test('quests: feasible, stable for the day, paid once', () => {
  const supply = { questions: 24, due: 0, slipped: 3, fresh: 20, topics: 3, openChallenges: 0, openTraps: 0, gauntletBest: 0, daysStudied: 5 }
  const quests = pickQuests(supply, '2027-03-01')
  assert.equal(quests.length, 3)
  assert.deepEqual(quests, pickQuests(supply, '2027-03-01'))
  assert.equal(quests[0]!.kind, 'fix')
  assert.equal(pickQuests({ ...supply, questions: 2, slipped: 0, fresh: 2, topics: 1 }, 'x').length, 0)
  const day = dayKey(T0)
  const withQuest: RewardsState = { ...emptyRewards, quests: { day, items: [{ kind: 'new', target: 3 }], done: [] } }
  const { state, events } = play(withQuest, [], deck.questions.slice(0, 5).map((q, i) => at(q.id, true, T0 + i * 1000)))
  assert.equal(events.filter((e) => e.type === 'quest').length, 1)
  assert.equal(events.filter((e) => e.type === 'quests').length, 1)
  assert.equal(questProgress({ kind: 'new', target: 3 }, state.days[day]), 3)
})

test('activities: labs and traps pay once', () => {
  const ctx = { now: T0, accent: 'moss' as const, available: 24 }
  const once = applyActivity(emptyRewards, { type: 'lab', key: 'lab:d:1', ink: 40 }, ctx)
  assert.equal(once.state.ink, 40)
  assert.equal(applyActivity(once.state, { type: 'lab', key: 'lab:d:1', ink: 40 }, ctx).state.ink, 40)
  assert.equal(applyActivity(emptyRewards, { type: 'wager', chips: -8 }, ctx).state.ink, 0)
})

test('seals: no duplicates, a rare within ten, set completes at 36', () => {
  for (let seed = 1; seed <= 40; seed++) {
    let x = seed * 7919
    const random = () => ((x = (x * 48271) % 2147483647) / 2147483647)
    let owned: EarnedSeal[] = []
    let state: RewardsState = { ...emptyRewards, pending: Array.from({ length: 40 }, () => ({ reason: 'goal' as const, at: 0, accent: 'moss' as const })) }
    for (let i = 0; i < 40; i++) {
      state = pressSeal(state, random, i).state
      if (i === 9) assert.ok(state.seals.some((s) => ['rare', 'gilt'].includes(SEALS.find((d) => d.id === s.id)!.rarity)), `seed ${seed}`)
    }
    owned = state.seals
    assert.equal(new Set(owned.map((s) => s.id)).size, 36)
    assert.equal(state.ink, 4 * 40)
    assert.equal(rollSeal(owned, random), null)
  }
})

test('seals: 36 distinct designs that stay inside the frame', () => {
  assert.equal(new Set(SEALS.map((s) => s.id)).size, 36)
  assert.deepEqual(['common', 'fine', 'rare', 'gilt'].map((r) => SEALS.filter((s) => s.rarity === r).length), [18, 10, 6, 2])
  for (const s of SEALS) {
    const { first, second } = drawSeal(s)
    for (const l of [...first, ...second]) {
      const nums = l.d.match(/-?\d+(\.\d+)?/g)!.map(Number)
      assert.ok(nums.every(Number.isFinite), s.id)
      for (let i = 0; i < nums.length; i += 2) assert.ok(Math.hypot(nums[i]!, nums[i + 1]!) <= 97, `${s.id} ${Math.hypot(nums[i]!, nums[i + 1]!)}`)
    }
  }
})

test('daily set: right size, mixed, no repeats of what was right today', () => {
  const history = [...deck.questions.slice(0, 6).map((q) => at(q.id, false, T0 - DAY)), ...deck.questions.slice(6, 12).map((q) => at(q.id, true, T0 - 3 * DAY))]
  const set = buildDailySet(deck, history, { size: 10, now: T0 })
  assert.equal(set.ids.length, 10)
  assert.equal(new Set(set.ids).size, 10)
  assert.deepEqual([set.slipped, set.due, set.fresh], [4, 5, 1])
  assert.deepEqual(set.ids, buildDailySet(deck, history, { size: 10, now: T0 }).ids)
  const all = deck.questions.map((q) => at(q.id, true, T0))
  assert.equal(buildDailySet(deck, all, { size: 10, now: T0 + 1000 }).ids.length, 0)
})

test('interleave and gauntlet keep every question', () => {
  assert.equal(new Set(interleave(deck.questions).map((q) => q.id)).size, 24)
  const g = buildGauntlet(deck, [], 'all', 'x')
  assert.equal(new Set(g).size, 24)
  assert.ok(g.indexOf('q0') < g.indexOf('q20'))
})

test('stored rewards survive a round trip and reject junk', () => {
  const { state } = play(emptyRewards, [], deck.questions.slice(0, 12).map((q, i) => at(q.id, i % 4 !== 0, T0 + i * 1000)))
  const pressed = pressSeal(state, () => 0.5, T0).state
  assert.deepEqual(readRewards(JSON.parse(JSON.stringify(pressed))), pressed)
  assert.equal(readRewards({ hello: 1 }), null)
  const junk = readRewards({ version: 1, ink: 'x', days: { nope: 1, '2027-01-01': null }, seals: [{ id: 'fake' }], inkColor: 'irongall', goal: 9999 })!
  assert.deepEqual([junk.ink, junk.seals.length, junk.inkColor, junk.goal], [0, 0, 'ultramarine', 10])
})

test('history from version A is credited', () => {
  const state = seedFromHistory([deck], [at('q0', true, T0 - DAY), at('q1', false, T0 - DAY), at('q1', true, T0)])
  assert.equal(state.ink, 10 + 2 + 20)
  assert.equal(streakOf(state, T0).streak, 2)
})

test('missing on purpose to win a question back does not pay twice', () => {
  const loop = Array.from({ length: 6 }, (_, i) => at('q0', i % 2 === 1, T0 + i * 1000))
  const { awards } = play(emptyRewards, [], loop)
  assert.deepEqual(awards.map((a) => a.kind), ['miss', 'won-back', 'miss', 'repeat', 'miss', 'repeat'])
  assert.equal(awards[2]!.total + awards[4]!.total, 0)
})

test('coming back mid-day still reaches the goal', () => {
  const { state, history } = play(emptyRewards, [], deck.questions.slice(0, 6).map((q, i) => at(q.id, i > 3, T0 + i * 1000)))
  const set = buildDailySet(deck, history, { size: 4, now: T0 + 60_000 })
  const after = play(state, history, set.ids.map((id, i) => at(id, true, T0 + 60_000 + i * 1000)))
  assert.equal(after.state.days[dayKey(T0)]!.answers, 10)
  assert.equal(after.state.days[dayKey(T0)]!.goalMet, true)
})

test('lowering the goal below what is done earns the seal', () => {
  const { state } = play(emptyRewards, [], deck.questions.slice(0, 6).map((q, i) => at(q.id, true, T0 + i * 1000)))
  const { state: next, events } = changeGoal(state, 5, { now: T0 + 10_000, accent: 'moss', available: 24 })
  assert.equal(events.filter((e) => e.type === 'goal').length, 1)
  assert.equal(next.pending.length, state.pending.length + 1)
  assert.equal(state.goal, 10)
})

test('a spare seal turned into ink can still reach a level', () => {
  const seals = SEALS.map((s) => ({ id: s.id, at: 0, reason: 'goal' as const, accent: 'moss' as const }))
  const { state, events } = pressSeal({ ...emptyRewards, ink: levelStart(3) - 1, seals, pending: [{ reason: 'goal', at: 0, accent: 'moss' }] }, () => 0.5, T0)
  assert.equal(levelFor(state.ink).level, 3)
  assert.equal(events.filter((e) => e.type === 'level').length, 1)
})

test('absurd stored numbers load at once and keep every waiting seal', () => {
  const pending = Array.from({ length: 80 }, () => ({ reason: 'goal', at: T0, accent: 'moss', topic: 'Cells' }))
  const read = readRewards({ version: 1, ink: 1e300, pending })!
  assert.ok(Number.isFinite(levelFor(read.ink).level))
  assert.deepEqual(read.pending[79], pending[79])
  for (const level of [1, 2, 3, 17, 400]) assert.deepEqual([levelFor(levelStart(level)).level, levelFor(levelStart(level + 1) - 1).level], [level, level])
})

test('quests: first days stay simple, and one always comes with the daily set', () => {
  const supply = { questions: 24, due: 0, slipped: 0, fresh: 24, topics: 3, openChallenges: 2, openTraps: 3, gauntletBest: 0, daysStudied: 0 }
  for (let d = 1; d <= 28; d++) {
    const day = `2027-02-${String(d).padStart(2, '0')}`
    const first = pickQuests(supply, day)
    assert.equal(first.length, 3)
    assert.ok(first.every((q) => !['exam', 'gauntlet', 'lab'].includes(q.kind)))
    assert.ok(['run', 'topics', 'new'].includes(first[0]!.kind))
    assert.ok(['run', 'topics', 'new'].includes(pickQuests({ ...supply, daysStudied: 9 }, day)[0]!.kind))
  }
  // Missing one or two of what is due must not put the quest out of reach.
  assert.equal(pickQuests({ ...supply, due: 5 }, 'x').find((q) => q.kind === 'due')!.target, 3)
})

test('a seal remembers what was being studied', () => {
  const { state } = play(emptyRewards, [], deck.questions.slice(0, 10).map((q, i) => at(q.id, true, T0 + i * 1000)))
  const goal = state.pending.find((p) => p.reason === 'goal')!
  assert.equal(goal.topic, 'a')
  const pressed = pressSeal({ ...state, pending: [goal] }, () => 0.5, T0).state
  assert.equal(readRewards(JSON.parse(JSON.stringify(pressed)))!.seals[0]!.topic, 'a')
})

test('tomorrow counts what the schedule brings back', () => {
  const history = [at('q0', true, T0), at('q1', false, T0), at('q2', true, T0 - 9 * DAY), at('q2', true, T0 - 8 * DAY), at('q2', true, T0)]
  assert.deepEqual(comingTomorrow(deck, buildMemory(deck, history), T0), { count: 2, nemeses: 0 })
  const nemesis = [0, 1, 2].map((i) => at('q3', false, T0 - DAY + i * 1000)).concat(at('q3', true, T0))
  assert.deepEqual(comingTomorrow(deck, buildMemory(deck, nemesis), T0), { count: 1, nemeses: 1 })
})
