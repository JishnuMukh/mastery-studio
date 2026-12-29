import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { announce, getStorage, onOtherTab, readVersionA, type StorageBackend } from '@/lib/storage/db'
import { Button } from '@/components/ui/Button'
import type { Deck, StudyMode, Topic, TopicFilter } from '@/types/deck'
import type { Attempt } from '@/types/progress'
import {
  emptyChallenge,
  emptyProgress,
  initialLibrary,
  readLibraryState,
  studyReducer,
  type ChallengeProgress,
  type LibraryState,
  type StudyState,
} from './studyState'

const STUDY_KEY = 'study'
export const REWARDS_KEY = 'rewards'
const FROM_A_KEY = 'copied-from-a'

export interface RestoreData {
  decks: Deck[]
  attempts: Attempt[]
  library: LibraryState
  /** Reward data as stored; `RewardsProvider` validates it. Missing in version A backups. */
  rewards?: unknown
}

interface LibraryContextValue {
  /** `failed`: saved data exists but could not be read, so nothing may be written over it. */
  status: 'loading' | 'ready' | 'failed'
  /** False when the browser blocks IndexedDB and data lives in memory only. */
  persistent: boolean
  decks: Deck[]
  /** The open deck, or null when the library is empty. */
  deck: Deck | null
  library: LibraryState
  attempts: Attempt[]
  /** Reward data found in storage or a backup. `epoch` changes each time it is replaced. */
  storedRewards: { value: unknown; epoch: number }
  /** What was copied over from version A on this visit, if anything. */
  copiedFromA: { decks: number; attempts: number } | null
  setDeck: (deckId: string) => void
  /** Saves (creates or replaces) a deck. `select` opens it afterwards. */
  saveDeck: (deck: Deck, options?: { select?: boolean }) => Promise<void>
  /** Deletes a deck with its progress and answer history. */
  deleteDeck: (deckId: string) => Promise<void>
  recordAttempts: (attempts: Attempt[]) => void
  /** Replaces every deck, answer and progress record (backup restore). */
  restore: (data: RestoreData) => Promise<void>
}

interface StudyContextValue {
  decks: Deck[]
  deck: Deck
  topic: Topic | null
  state: StudyState
  attempts: Attempt[]
  topicById: (id: string) => Topic | undefined
  challengeProgress: (id: string) => ChallengeProgress
  setDeck: (deckId: string) => void
  setTopic: (topicId: TopicFilter) => void
  setMode: (mode: StudyMode) => void
  toggleQuestionBookmark: (questionId: string) => void
  toggleTrapReviewed: (trapId: string) => void
  toggleTrapBookmark: (trapId: string) => void
  updateChallenge: (challengeId: string, patch: Partial<ChallengeProgress>) => void
  recordAttempts: (attempts: Attempt[]) => void
}

const LibraryContext = createContext<LibraryContextValue | null>(null)
const StudyContext = createContext<StudyContextValue | null>(null)

const byCreated = (a: Deck, b: Deck) => a.createdAt.localeCompare(b.createdAt)

export function StudyProvider({ children }: { children: ReactNode }) {
  const [library, dispatch] = useReducer(studyReducer, initialLibrary)
  const [decks, setDecks] = useState<Deck[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [persistent, setPersistent] = useState(true)
  const [storedRewards, setStoredRewards] = useState<{ value: unknown; epoch: number }>({ value: null, epoch: 0 })
  const [copiedFromA, setCopiedFromA] = useState<{ decks: number; attempts: number } | null>(null)
  const storage = useRef<StorageBackend | null>(null)
  /** The library as last read from or written to storage; equal means nothing to save. */
  const synced = useRef<LibraryState | null>(null)

  // Load everything once.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const store = await getStorage()
      let data = await store.loadAll()
      // First visit to version B: start from a copy of version A's decks and progress.
      if (!data.decks.length && !data.kv[FROM_A_KEY]) {
        const old = await readVersionA()
        if (cancelled) return
        if (old) {
          // Ink already earned here stays; untouched rewards are left out so A's answers get credited.
          const earned = (data.kv[REWARDS_KEY] as { ink?: number } | undefined)?.ink ? { [REWARDS_KEY]: data.kv[REWARDS_KEY] } : {}
          const kv = { ...earned, [STUDY_KEY]: old.kv[STUDY_KEY], [FROM_A_KEY]: true }
          try {
            data = { decks: old.decks, attempts: await store.replaceAll({ decks: old.decks, attempts: old.attempts, kv }), kv }
            setCopiedFromA({ decks: old.decks.length, attempts: old.attempts.length })
          } catch {
            // Not enough room, for example. Start without the copy; the next visit tries again.
          }
        }
      }
      if (cancelled) return
      storage.current = store
      setPersistent(store.persistent)
      setDecks([...data.decks].sort(byCreated))
      setAttempts(data.attempts)
      const saved = readLibraryState(data.kv[STUDY_KEY])
      synced.current = saved
      dispatch({ type: 'hydrate', state: saved })
      setStoredRewards({ value: data.kv[REWARDS_KEY], epoch: 1 })
      setStatus('ready')
    })().catch(() => !cancelled && setStatus('failed'))
    return () => {
      cancelled = true
    }
  }, [])

  // Persist study state shortly after each change, and immediately when the page hides.
  const latest = useRef(library)
  latest.current = library
  const save = useCallback(() => {
    const value = latest.current
    if (!storage.current || value === synced.current) return
    synced.current = value
    storage.current.setKV(STUDY_KEY, value).then(
      () => announce('study'),
      () => undefined,
    )
  }, [])
  useEffect(() => {
    if (status !== 'ready') return
    const timer = window.setTimeout(save, 250)
    return () => window.clearTimeout(timer)
  }, [library, status, save])
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === 'hidden') save()
    }
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', save)
    return () => {
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', save)
    }
  }, [save])

  // Another tab saved something: take it in. Topic and mode stay as they are here.
  useEffect(() => {
    if (status !== 'ready') return
    return onOtherTab((what) => {
      void storage.current?.loadAll().then((data) => {
        if (what === 'rewards' || what === 'library') setStoredRewards((prev) => ({ value: data.kv[REWARDS_KEY], epoch: prev.epoch + 1 }))
        if (what === 'attempts' || what === 'library') setAttempts(data.attempts)
        if (what === 'library') setDecks([...data.decks].sort(byCreated))
        if (what === 'study' || what === 'library') {
          const merged = { ...latest.current, progress: readLibraryState(data.kv[STUDY_KEY]).progress }
          synced.current = merged
          dispatch({ type: 'hydrate', state: merged })
        }
      }).catch(() => undefined)
    })
  }, [status])

  const deck = decks.find((d) => d.id === library.deckId) ?? decks[0] ?? null

  // Keep the stored deck id pointing at a deck that exists.
  useEffect(() => {
    if (status === 'ready' && (deck?.id ?? null) !== library.deckId) dispatch({ type: 'set-deck', deckId: deck?.id ?? null })
  }, [deck, library.deckId, status])

  const setDeck = useCallback((deckId: string) => dispatch({ type: 'set-deck', deckId }), [])

  const saveDeck = useCallback(async (next: Deck, options?: { select?: boolean }) => {
    await storage.current?.putDeck(next)
    announce('library')
    setDecks((list) => {
      const exists = list.some((d) => d.id === next.id)
      return exists ? list.map((d) => (d.id === next.id ? next : d)) : [...list, next].sort(byCreated)
    })
    if (options?.select) dispatch({ type: 'set-deck', deckId: next.id })
  }, [])

  const deleteDeck = useCallback(async (deckId: string) => {
    await storage.current?.deleteDeck(deckId)
    announce('library')
    setDecks((list) => list.filter((d) => d.id !== deckId))
    setAttempts((list) => list.filter((a) => a.deckId !== deckId))
    dispatch({ type: 'forget-deck', deckId })
  }, [])

  const recordAttempts = useCallback((list: Attempt[]) => {
    if (!list.length) return
    // Show the answers at once; storage assigns ids in the background.
    setAttempts((prev) => [...prev, ...list])
    storage.current?.addAttempts(list).then(
      () => announce('attempts'),
      () => undefined,
    )
  }, [])

  const restore = useCallback(async (data: RestoreData) => {
    const store = storage.current
    const saved = store ? await store.replaceAll({ decks: data.decks, attempts: data.attempts, kv: { [STUDY_KEY]: data.library, [REWARDS_KEY]: data.rewards ?? null, [FROM_A_KEY]: true } }) : data.attempts
    announce('library')
    setDecks([...data.decks].sort(byCreated))
    setAttempts(saved)
    synced.current = data.library
    dispatch({ type: 'hydrate', state: data.library })
    setStoredRewards((prev) => ({ value: data.rewards, epoch: prev.epoch + 1 }))
  }, [])

  const libraryValue = useMemo<LibraryContextValue>(
    () => ({ status, persistent, decks, deck, library, attempts, storedRewards, copiedFromA, setDeck, saveDeck, deleteDeck, recordAttempts, restore }),
    [status, persistent, decks, deck, library, attempts, storedRewards, copiedFromA, setDeck, saveDeck, deleteDeck, recordAttempts, restore],
  )

  const studyValue = useMemo<StudyContextValue | null>(() => {
    if (!deck) return null
    const progress = library.progress[deck.id] ?? emptyProgress
    const topicById = (id: string) => deck.topics.find((t) => t.id === id)
    const topic = library.topicId === 'all' ? null : (topicById(library.topicId) ?? null)
    return {
      decks,
      deck,
      // A topic id left over from another deck falls back to "all".
      topic,
      state: { ...progress, deckId: deck.id, topicId: topic ? topic.id : 'all', mode: library.mode },
      attempts,
      topicById,
      challengeProgress: (id) => progress.challenges[id] ?? emptyChallenge,
      setDeck,
      setTopic: (topicId) => dispatch({ type: 'set-topic', topicId }),
      setMode: (mode) => dispatch({ type: 'set-mode', mode }),
      toggleQuestionBookmark: (questionId) => dispatch({ type: 'toggle-question-bookmark', questionId }),
      toggleTrapReviewed: (trapId) => dispatch({ type: 'toggle-trap-reviewed', trapId }),
      toggleTrapBookmark: (trapId) => dispatch({ type: 'toggle-trap-bookmark', trapId }),
      updateChallenge: (challengeId, patch) => dispatch({ type: 'update-challenge', challengeId, patch }),
      recordAttempts,
    }
  }, [deck, decks, library, attempts, setDeck, recordAttempts])

  return (
    <LibraryContext.Provider value={libraryValue}>
      <StudyContext.Provider value={studyValue}>{children}</StudyContext.Provider>
    </LibraryContext.Provider>
  )
}

/** Library-level access; works with no decks. */
export function useLibrary() {
  const ctx = useContext(LibraryContext)
  if (!ctx) throw new Error('useLibrary must be used inside StudyProvider')
  return ctx
}

/** Study access for the open deck. Only rendered below <DeckGate>, where a deck exists. */
export function useStudy() {
  const ctx = useContext(StudyContext)
  if (!ctx) throw new Error('useStudy must be used where a deck is open (inside DeckGate)')
  return ctx
}

/** Renders `children` when a deck is open, otherwise `fallback`. Shows nothing while loading. */
export function DeckGate({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const { status, deck } = useLibrary()
  if (status === 'loading') return null
  if (status === 'failed') {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="max-w-sm">
          <h1 className="font-serif text-[2rem] leading-tight">Your decks could not be opened</h1>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">They are still saved in this browser, and nothing has been changed. Close other tabs with Mastery Studio open, then try again.</p>
          <Button variant="primary" className="mt-5" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      </main>
    )
  }
  return deck ? children : fallback
}
