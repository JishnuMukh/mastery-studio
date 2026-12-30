import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { REWARDS_KEY, useLibrary } from '@/app/providers/StudyProvider'
import { useToast } from '@/components/ui/Toast'
import { dayKey } from '@/lib/day'
import { setSoundEnabled } from '@/lib/sound'
import { announce, getStorage } from '@/lib/storage/db'
import type { Deck, Topic } from '@/types/deck'
import type { Attempt } from '@/types/progress'
import { INK_COLORS, levelFor } from './model/ink'
import { describeEvent } from './describe'
import { buildMemory, workload } from './model/memory'
import { pickQuests } from './model/quests'
import type { SealDesign } from './model/seals'
import { applyActivity, applyAnswers, changeGoal, emptyRewards, pressSeal, readRewards, seedFromHistory, spendRestDays, type Activity, type Outcome, type RewardsState } from './model/state'

const INK_CACHE = 'ms-b-ink'

interface RewardsContextValue {
  ready: boolean
  state: RewardsState
  /** Local calendar day; changes at midnight while the app is open. */
  today: string
  award: (deck: Deck, attempts: Attempt[], run: { length: number; counts: boolean }) => Outcome
  record: (activity: Activity, topic: Topic | undefined) => Outcome
  /** Presses the oldest waiting seal; null means the set is complete and ink was paid instead. */
  press: () => SealDesign | null
  setGoal: (goal: number) => void
  setInkColor: (id: string) => void
  setSound: (on: boolean) => void
}

const RewardsContext = createContext<RewardsContextValue | null>(null)

function useToday() {
  const [today, setToday] = useState(() => dayKey(Date.now()))
  useEffect(() => {
    const check = () => setToday(dayKey(Date.now()))
    const id = window.setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

export function RewardsProvider({ children }: { children: ReactNode }) {
  const { status, deck, decks, attempts, library, storedRewards, copiedFromA } = useLibrary()
  const notify = useToast()
  const today = useToday()
  const [state, setState] = useState<RewardsState | null>(null)
  // Several rewards can land in one event, so writes go through a ref that is always current.
  const latest = useRef<RewardsState>(emptyRewards)
  const [loadedEpoch, setLoadedEpoch] = useState(0)
  /** Rewards as last read or written. This tab only saves when it has something new, so an idle tab never overwrites a busy one. */
  const synced = useRef<RewardsState | null>(null)

  const commit = useCallback((next: RewardsState) => {
    latest.current = next
    setState(next)
  }, [])

  // Load, or credit the answers that were there before rewards existed.
  useEffect(() => {
    if (status !== 'ready' || loadedEpoch === storedRewards.epoch) return
    const stored = readRewards(storedRewards.value)
    synced.current = stored
    setLoadedEpoch(storedRewards.epoch)
    commit(stored ?? seedFromHistory(decks, attempts))
  }, [status, storedRewards, loadedEpoch, decks, attempts, commit])

  const ready = state !== null && loadedEpoch === storedRewards.epoch

  // A short break costs a rest day, not the streak.
  useEffect(() => {
    if (!ready) return
    const { state: next, used } = spendRestDays(latest.current, Date.now())
    if (!used) return
    commit(next)
    notify(used === 1 ? 'A rest day covered yesterday. Your streak is safe.' : `${used} rest days covered your break. Your streak is safe.`, 'reward')
  }, [ready, today, storedRewards.epoch, commit, notify])

  const welcomed = useRef(false)
  useEffect(() => {
    if (!ready || !copiedFromA || welcomed.current) return
    welcomed.current = true
    const { decks: d, attempts: n } = copiedFromA
    notify(`Copied ${d} ${d === 1 ? 'deck' : 'decks'} and ${n} ${n === 1 ? 'answer' : 'answers'} from Mastery Studio`)
  }, [ready, copiedFromA, notify])

  // Pick the day's quests once there is a deck that can supply them.
  useEffect(() => {
    if (!ready || !deck || latest.current.quests.day === today) return
    const load = workload(deck, buildMemory(deck, attempts), Date.now())
    const progress = library.progress[deck.id]
    const items = pickQuests(
      {
        questions: deck.questions.length,
        due: load.due.length,
        slipped: load.slipped.length,
        fresh: load.fresh.length,
        topics: new Set(deck.questions.map((q) => q.topicId)).size,
        openChallenges: deck.challenges.filter((c) => !latest.current.claimed.includes(`lab:${deck.id}:${c.id}`)).length,
        openTraps: deck.traps.filter((t) => !progress?.reviewedTraps.includes(t.id) && !latest.current.claimed.includes(`trap:${deck.id}:${t.id}`)).length,
        gauntletBest: latest.current.records.gauntlet[deck.id] ?? 0,
        daysStudied: Object.entries(latest.current.days).filter(([day, d]) => day !== today && d.counted).length,
      },
      today,
    )
    if (items.length) commit({ ...latest.current, quests: { day: today, items, done: [] } })
  }, [ready, deck, today, attempts, library.progress, commit])

  // Persist soon after each change, and at once when the page hides.
  useEffect(() => {
    if (!state) return
    const save = () => {
      const value = latest.current
      if (value === synced.current) return
      synced.current = value
      getStorage()
        .then((s) => s.setKV(REWARDS_KEY, value))
        .then(
          () => announce('rewards'),
          () => undefined,
        )
    }
    const timer = window.setTimeout(save, 250)
    const flush = () => document.visibilityState === 'hidden' && save()
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', save)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', save)
    }
  }, [state])

  const inkColor = state?.inkColor
  useEffect(() => {
    if (!inkColor) return
    document.documentElement.dataset.ink = inkColor
    // Remembered so the next visit paints in the right colour from the first frame.
    try {
      localStorage.setItem(INK_CACHE, inkColor)
    } catch {
      /* Storage blocked: the colour is applied after load instead. */
    }
  }, [inkColor])
  useEffect(() => setSoundEnabled(state?.sound ?? false), [state?.sound])

  const attemptsRef = useRef(attempts)
  attemptsRef.current = attempts

  const award = useCallback(
    (d: Deck, list: Attempt[], run: { length: number; counts: boolean }) => {
      const now = Date.now()
      const day = dayKey(now)
      const history = attemptsRef.current
      const outcome = applyAnswers(latest.current, {
        attempts: list,
        deck: d,
        memory: buildMemory(d, history),
        answeredToday: new Set(history.filter((a) => dayKey(a.at) === day).map((a) => `${a.deckId}:${a.questionId}`)),
        run: run.length,
        runs: run.counts,
        now,
      })
      commit(outcome.state)
      return outcome
    },
    [commit],
  )

  const deckSize = deck?.questions.length ?? 0
  const record = useCallback(
    (activity: Activity, topic: Topic | undefined) => {
      const outcome = applyActivity(latest.current, activity, { now: Date.now(), accent: topic?.accent ?? 'ochre', topic: topic?.name, available: deckSize })
      commit(outcome.state)
      return outcome
    },
    [commit, deckSize],
  )

  const press = useCallback(() => {
    const random = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32
    const { state: next, seal, events } = pressSeal(latest.current, random, Date.now())
    commit(next)
    events.forEach((e) => notify(describeEvent(e), 'reward'))
    return seal
  }, [commit, notify])

  const value = useMemo<RewardsContextValue>(
    () => ({
      ready,
      state: state ?? emptyRewards,
      today,
      award,
      record,
      press,
      setGoal: (goal) => {
        const { state: next, events } = changeGoal(latest.current, goal, { now: Date.now(), accent: deck?.topics[0]?.accent ?? 'ochre', available: deckSize })
        commit(next)
        events.forEach((e) => notify(describeEvent(e), 'reward'))
      },
      setInkColor: (id) => {
        const color = INK_COLORS.find((c) => c.id === id)
        if (color && color.level <= levelFor(latest.current.ink).level) commit({ ...latest.current, inkColor: id })
      },
      setSound: (on) => {
        setSoundEnabled(on)
        commit({ ...latest.current, sound: on })
      },
    }),
    [ready, state, today, award, record, press, commit, notify, deck, deckSize],
  )

  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>
}

export function useRewards() {
  const ctx = useContext(RewardsContext)
  if (!ctx) throw new Error('useRewards must be used inside RewardsProvider')
  return ctx
}

/** Holds the app back for the moment between decks and rewards loading, so the first daily set knows what is already done. */
export function RewardsReady({ children }: { children: ReactNode }) {
  const { ready } = useRewards()
  // Once shown, stay shown: an update from another tab must not end the session on screen.
  const shown = useRef(false)
  if (ready) shown.current = true
  return shown.current ? children : null
}
