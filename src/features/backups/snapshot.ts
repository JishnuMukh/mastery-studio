import type { RestoreData } from '@/app/providers/StudyProvider'
import { readLibraryState, type DeckProgress, type LibraryState } from '@/app/providers/studyState'
import type { ThemePreference } from '@/app/providers/ThemeProvider'
import { readRewards, type RewardsState } from '@/features/rewards/model/state'
import { normalizeDeck } from '@/features/decks/model/normalize'
import { isStudyMode, type Deck } from '@/types/deck'
import type { Attempt } from '@/types/progress'

/**
 * Backup format, version 2: everything needed to rebuild this browser's data —
 * decks, per-deck progress, answer history and preferences.
 * Version 1 came from the preview build, which only had sample decks.
 */
/** The app's first name. Kept so backups made before the rename, and by version A, still restore. */
export const BACKUP_APP = 'mastery-studio'
export const BACKUP_VERSION = 2

export interface BackupSnapshot {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: string
  preferences: { theme: ThemePreference; deckId: string | null; topicId: string; mode: LibraryState['mode'] }
  decks: Deck[]
  progress: Record<string, DeckProgress>
  attempts: Attempt[]
  /** Ink, streak, seals and quests. Added in version B; version A ignores it. */
  rewards?: RewardsState
}

export function buildSnapshot(input: { library: LibraryState; decks: Deck[]; attempts: Attempt[]; theme: ThemePreference; rewards?: RewardsState }, now = new Date()): BackupSnapshot {
  const { library, decks, attempts, theme, rewards } = input
  const deckIds = new Set(decks.map((d) => d.id))
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    preferences: { theme, deckId: library.deckId, topicId: library.topicId, mode: library.mode },
    decks,
    progress: Object.fromEntries(Object.entries(library.progress).filter(([id]) => deckIds.has(id))),
    attempts: attempts.filter((a) => deckIds.has(a.deckId)).map(({ id: _id, ...a }) => a),
    ...(rewards ? { rewards } : {}),
  }
}

export interface ValidBackup {
  snapshot: BackupSnapshot
  restore: RestoreData
  theme: ThemePreference
}
export type ParseResult = { ok: true; backup: ValidBackup } | { ok: false; error: string }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function readAttempt(v: unknown, deckIds: Set<string>): Attempt | null {
  if (!isObject(v)) return null
  const { deckId, questionId, topicId, selected, correct, elapsedMs, at, sessionId, mode, confidence } = v
  if (typeof deckId !== 'string' || !deckIds.has(deckId) || typeof questionId !== 'string' || typeof topicId !== 'string') return null
  if (typeof selected !== 'number' || typeof correct !== 'boolean' || typeof elapsedMs !== 'number' || typeof at !== 'number') return null
  return {
    deckId,
    questionId,
    topicId,
    selected,
    correct,
    elapsedMs: Math.max(0, elapsedMs),
    at,
    sessionId: typeof sessionId === 'string' ? sessionId : `${deckId}:${at}`,
    mode: isStudyMode(mode) ? mode : 'practice',
    ...(confidence === 1 || confidence === 2 || confidence === 3 ? { confidence } : {}),
  }
}

export function validateSnapshot(value: unknown): ParseResult {
  if (!isObject(value)) return { ok: false, error: 'The file does not contain a backup.' }
  if (value.app !== BACKUP_APP) return { ok: false, error: 'This file is not a Testerday backup. To add questions, use Import deck instead.' }
  if (value.version === 1) return { ok: false, error: 'This backup is from the preview version, which only had sample decks. There is nothing in it to restore.' }
  if (value.version !== BACKUP_VERSION) return { ok: false, error: `Backup version ${String(value.version)} is not supported by this version of the app.` }
  if (!Array.isArray(value.decks) || typeof value.exportedAt !== 'string') return { ok: false, error: 'The backup is missing its decks.' }

  const decks: Deck[] = []
  for (const [i, raw] of value.decks.entries()) {
    const result = normalizeDeck(raw, { source: isObject(raw) && raw.source === 'created' ? 'created' : 'imported', keepIds: true, allowEmpty: true, now: isObject(raw) && typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined })
    if (!result.deck) {
      const title = isObject(raw) && typeof raw.title === 'string' ? `“${raw.title}”` : `number ${i + 1}`
      return { ok: false, error: `Deck ${title} in the backup is damaged: ${result.errors[0]?.message ?? 'unknown problem'}` }
    }
    decks.push(result.deck)
  }
  const deckIds = new Set(decks.map((d) => d.id))
  const attempts = (Array.isArray(value.attempts) ? value.attempts : []).map((a) => readAttempt(a, deckIds)).filter((a): a is Attempt => a !== null)
  const prefs = isObject(value.preferences) ? value.preferences : {}
  const library = readLibraryState({ ...prefs, progress: value.progress })
  if (library.deckId && !deckIds.has(library.deckId)) library.deckId = decks[0]?.id ?? null
  const rewards = readRewards(value.rewards) ?? undefined
  const theme: ThemePreference = prefs.theme === 'light' || prefs.theme === 'dark' ? prefs.theme : 'system'
  const snapshot: BackupSnapshot = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: value.exportedAt,
    preferences: { theme, deckId: library.deckId, topicId: library.topicId, mode: library.mode },
    decks,
    progress: library.progress,
    attempts,
    ...(rewards ? { rewards } : {}),
  }
  return { ok: true, backup: { snapshot, restore: { decks, attempts, library, rewards }, theme } }
}

export function parseBackupJson(text: string): ParseResult {
  try {
    return validateSnapshot(JSON.parse(text))
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' }
  }
}

/* ---------- Backup codes ----------
 * "MS2." + base64url(deflate-raw(JSON)). Browsers without CompressionStream
 * get "MS2J." + base64url(JSON), which every version can read.
 */
const CODE_PREFIX = 'MS2.'
const PLAIN_PREFIX = 'MS2J.'

function toBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(code: string) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(b64 + '==='.slice((b64.length + 3) % 4))
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encodeBackupCode(snapshot: BackupSnapshot) {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
  if (typeof CompressionStream === 'undefined') return PLAIN_PREFIX + toBase64Url(bytes)
  return CODE_PREFIX + toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')))
}

export async function decodeBackupCode(input: string): Promise<ParseResult> {
  const code = input.replace(/\s+/g, '')
  if (code.startsWith('MS1.')) return { ok: false, error: 'This code is from the preview version, which only had sample decks. There is nothing in it to restore.' }
  try {
    if (code.startsWith(PLAIN_PREFIX)) return validateSnapshot(JSON.parse(new TextDecoder().decode(fromBase64Url(code.slice(PLAIN_PREFIX.length)))))
    if (!code.startsWith(CODE_PREFIX)) return { ok: false, error: 'Backup codes start with “MS2.”. Check that the whole code was pasted.' }
    if (typeof DecompressionStream === 'undefined') return { ok: false, error: 'This browser cannot read compressed backup codes. Use a backup file instead.' }
    const bytes = await pipe(fromBase64Url(code.slice(CODE_PREFIX.length)), new DecompressionStream('deflate-raw'))
    return validateSnapshot(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return { ok: false, error: 'The code is incomplete or damaged. Copy it again from the original device.' }
  }
}

export function downloadJson(snapshot: BackupSnapshot) {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `testerday-backup-${snapshot.exportedAt.slice(0, 10)}.json`
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
