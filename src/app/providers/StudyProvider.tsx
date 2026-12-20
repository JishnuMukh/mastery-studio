import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { getStorage, type StorageBackend } from '@/lib/storage/db'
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

export interface RestoreData {
  decks: Deck[]
  attempts: Attempt[]
  library: LibraryState
}

interface LibraryContextValue {
  status: 'loading' | 'ready'
  /** False when the browser blocks IndexedDB and data lives in memory only. */
  persistent: boolean
  decks: Deck[]
  /** The open deck, or null when the library is empty. */
  deck: Deck | null
  library: LibraryState
  attempts: Attempt[]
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
  const [status, setStatus] = useState<'loading' | 'ready'>('loading')
  const [persistent, setPersistent] = useState(true)
  const storage = useRef<StorageBackend | null>(null)

  // Load everything once.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const store = await getStorage()
      const data = await store.loadAll().catch(() => ({ decks: [], attempts: [], kv: {} as Record<string, unknown> }))
      if (cancelled) return
      storage.current = store
      setPersistent(store.persistent)
      setDecks([...data.decks].sort(byCreated))
      setAttempts(data.attempts)
      dispatch({ type: 'hydrate', state: readLibraryState(data.kv[STUDY_KEY]) })
      setStatus('ready')
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Persist study state shortly after each change, and immediately when the page hides.
  const latest = useRef(library)
  latest.current = library
  useEffect(() => {
    if (status !== 'ready') return
    const save = () => void storage.current?.setKV(STUDY_KEY, latest.current).catch(() => undefined)
    const timer = window.setTimeout(save, 250)
    return () => window.clearTimeout(timer)
  }, [library, status])
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === 'hidden') void storage.current?.setKV(STUDY_KEY, latest.current).catch(() => undefined)
    }
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  const deck = decks.find((d) => d.id === library.deckId) ?? decks[0] ?? null

  // Keep the stored deck id pointing at a deck that exists.
  useEffect(() => {
    if (status === 'ready' && (deck?.id ?? null) !== library.deckId) dispatch({ type: 'set-deck', deckId: deck?.id ?? null })
  }, [deck, library.deckId, status])

  const setDeck = useCallback((deckId: string) => dispatch({ type: 'set-deck', deckId }), [])

  const saveDeck = useCallback(async (next: Deck, options?: { select?: boolean }) => {
    await storage.current?.putDeck(next)
    setDecks((list) => {
      const exists = list.some((d) => d.id === next.id)
      return exists ? list.map((d) => (d.id === next.id ? next : d)) : [...list, next].sort(byCreated)
    })
    if (options?.select) dispatch({ type: 'set-deck', deckId: next.id })
  }, [])

  const deleteDeck = useCallback(async (deckId: string) => {
    await storage.current?.deleteDeck(deckId)
    setDecks((list) => list.filter((d) => d.id !== deckId))
    setAttempts((list) => list.filter((a) => a.deckId !== deckId))
    dispatch({ type: 'forget-deck', deckId })
  }, [])

  const recordAttempts = useCallback((list: Attempt[]) => {
    if (!list.length) return
    // Show the answers at once; storage assigns ids in the background.
    setAttempts((prev) => [...prev, ...list])
    void storage.current?.addAttempts(list).catch(() => undefined)
  }, [])

  const restore = useCallback(async (data: RestoreData) => {
    const store = storage.current
    const saved = store ? await store.replaceAll({ decks: data.decks, attempts: data.attempts, kv: { [STUDY_KEY]: data.library } }) : data.attempts
    setDecks([...data.decks].sort(byCreated))
    setAttempts(saved)
    dispatch({ type: 'hydrate', state: data.library })
  }, [])

  const libraryValue = useMemo<LibraryContextValue>(
    () => ({ status, persistent, decks, deck, library, attempts, setDeck, saveDeck, deleteDeck, recordAttempts, restore }),
    [status, persistent, decks, deck, library, attempts, setDeck, saveDeck, deleteDeck, recordAttempts, restore],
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
  return deck ? children : fallback
}
