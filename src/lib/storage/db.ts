import type { Deck } from '@/types/deck'
import type { Attempt } from '@/types/progress'

/**
 * On-device storage. Three IndexedDB object stores:
 *   decks     — one record per deck (keyPath id)
 *   attempts  — every checked answer (auto-increment id, indexed by deckId)
 *   kv        — small documents such as study preferences and progress
 *
 * If IndexedDB is unavailable (some private windows block it), the same API
 * runs against memory and `persistent` is false, so the UI can say so.
 */

/**
 * Version B keeps its own database. Version A lives at the same web address
 * and uses `mastery-studio`, so sharing one would let either change the other.
 */
// Named before the app became Testerday. Renaming it would lose everyone's saved progress.
const DB_NAME = 'mastery-studio-b'
const VERSION_A_DB = 'mastery-studio'
const DB_VERSION = 1

export interface StorageBackend {
  persistent: boolean
  loadAll(): Promise<{ decks: Deck[]; attempts: Attempt[]; kv: Record<string, unknown> }>
  putDeck(deck: Deck): Promise<void>
  deleteDeck(deckId: string): Promise<void>
  addAttempts(attempts: Attempt[]): Promise<Attempt[]>
  setKV(key: string, value: unknown): Promise<void>
  /** Replace everything in one transaction (backup restore). */
  replaceAll(data: { decks: Deck[]; attempts: Attempt[]; kv: Record<string, unknown> }): Promise<Attempt[]>
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Storage transaction failed'))
  })

const result = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Storage request failed'))
  })

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB is not available'))
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('decks')) db.createObjectStore('decks', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv')
      if (!db.objectStoreNames.contains('attempts')) {
        const store = db.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true })
        store.createIndex('deckId', 'deckId')
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Could not open storage'))
    req.onblocked = () => reject(new Error('Storage is blocked by another open tab'))
  })
}

function indexedDbBackend(db: IDBDatabase): StorageBackend {
  return {
    persistent: true,
    async loadAll() {
      const tx = db.transaction(['decks', 'attempts', 'kv'], 'readonly')
      const kvStore = tx.objectStore('kv')
      const [decks, attempts, keys, values] = await Promise.all([
        result(tx.objectStore('decks').getAll() as IDBRequest<Deck[]>),
        result(tx.objectStore('attempts').getAll() as IDBRequest<Attempt[]>),
        result(kvStore.getAllKeys()),
        result(kvStore.getAll()),
      ])
      const kv: Record<string, unknown> = {}
      keys.forEach((k, i) => (kv[String(k)] = values[i]))
      return { decks, attempts, kv }
    },
    async putDeck(deck) {
      const tx = db.transaction('decks', 'readwrite')
      tx.objectStore('decks').put(deck)
      await done(tx)
    },
    async deleteDeck(deckId) {
      const tx = db.transaction(['decks', 'attempts'], 'readwrite')
      tx.objectStore('decks').delete(deckId)
      const index = tx.objectStore('attempts').index('deckId')
      const cursorReq = index.openKeyCursor(IDBKeyRange.only(deckId))
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result
        if (!cursor) return
        tx.objectStore('attempts').delete(cursor.primaryKey)
        cursor.continue()
      }
      await done(tx)
    },
    async addAttempts(attempts) {
      const tx = db.transaction('attempts', 'readwrite')
      const store = tx.objectStore('attempts')
      const ids = await Promise.all(attempts.map((a) => result(store.add(stripId(a)))))
      await done(tx)
      return attempts.map((a, i) => ({ ...a, id: Number(ids[i]) }))
    },
    async setKV(key, value) {
      const tx = db.transaction('kv', 'readwrite')
      tx.objectStore('kv').put(value, key)
      await done(tx)
    },
    async replaceAll(data) {
      const tx = db.transaction(['decks', 'attempts', 'kv'], 'readwrite')
      const decks = tx.objectStore('decks')
      const attempts = tx.objectStore('attempts')
      const kv = tx.objectStore('kv')
      decks.clear()
      attempts.clear()
      kv.clear()
      data.decks.forEach((d) => decks.put(d))
      Object.entries(data.kv).forEach(([k, v]) => kv.put(v, k))
      const ids = await Promise.all(data.attempts.map((a) => result(attempts.add(stripId(a)))))
      await done(tx)
      return data.attempts.map((a, i) => ({ ...a, id: Number(ids[i]) }))
    },
  }
}

function stripId(a: Attempt): Attempt {
  const { id: _id, ...rest } = a
  return rest
}

function memoryBackend(): StorageBackend {
  let decks = new Map<string, Deck>()
  let attempts: Attempt[] = []
  let kv: Record<string, unknown> = {}
  let nextId = 1
  const number = (list: Attempt[]) => list.map((a) => ({ ...a, id: nextId++ }))
  return {
    persistent: false,
    loadAll: async () => ({ decks: [...decks.values()], attempts: [...attempts], kv: { ...kv } }),
    putDeck: async (deck) => void decks.set(deck.id, deck),
    deleteDeck: async (deckId) => {
      decks.delete(deckId)
      attempts = attempts.filter((a) => a.deckId !== deckId)
    },
    addAttempts: async (list) => {
      const added = number(list)
      attempts.push(...added)
      return added
    },
    setKV: async (key, value) => void (kv[key] = value),
    replaceAll: async (data) => {
      decks = new Map(data.decks.map((d) => [d.id, d]))
      kv = { ...data.kv }
      attempts = number(data.attempts)
      return [...attempts]
    },
  }
}

/* ---------- Other tabs ---------- */

export type Changed = 'attempts' | 'study' | 'rewards' | 'library'
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(DB_NAME)

/** Tells other open tabs that something was saved, so they show it instead of later writing old data over it. */
export const announce = (what: Changed) => channel?.postMessage(what)

export function onOtherTab(listener: (what: Changed) => void) {
  const handle = (event: MessageEvent<Changed>) => listener(event.data)
  channel?.addEventListener('message', handle)
  return () => channel?.removeEventListener('message', handle)
}

type StoredData = Awaited<ReturnType<StorageBackend['loadAll']>>

/** Reads version A's decks and progress without changing them. Null when there are none. */
export function readVersionA(): Promise<StoredData | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    const req = indexedDB.open(VERSION_A_DB)
    // An upgrade means the database did not exist. Abort so none is created.
    req.onupgradeneeded = () => req.transaction?.abort()
    req.onblocked = req.onerror = (event) => {
      event.preventDefault?.()
      resolve(null)
    }
    req.onsuccess = () => {
      const db = req.result
      indexedDbBackend(db)
        .loadAll()
        .then((data) => resolve(data.decks.length ? data : null))
        .catch(() => resolve(null))
        .finally(() => db.close())
    }
  })
}

let backend: Promise<StorageBackend> | null = null

/** Opens storage once per page. Falls back to memory if IndexedDB fails. */
export function getStorage(): Promise<StorageBackend> {
  backend ??= openDb().then(
    (db) => {
      // Ask the browser not to evict study data under storage pressure.
      void navigator.storage?.persist?.().catch(() => undefined)
      return indexedDbBackend(db)
    },
    () => memoryBackend(),
  )
  return backend
}
