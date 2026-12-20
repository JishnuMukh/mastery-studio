import type { StudyState } from '@/app/providers/studyState'
import type { ThemePreference } from '@/app/providers/ThemeProvider'

/**
 * Backup format, version 1. Export and code generation are real; restoring a
 * snapshot into persistent storage is deferred to the persistence phase.
 */
export const BACKUP_APP = 'mastery-studio'
export const BACKUP_VERSION = 1

export interface BackupSnapshot {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: string
  deckId: string
  preferences: { theme: ThemePreference; mode: StudyState['mode']; topicId: string }
  progress: {
    bookmarkedQuestions: string[]
    reviewedTraps: string[]
    bookmarkedTraps: string[]
    challenges: Record<string, { status: string; hintsShown: number; solutionShown: boolean }>
  }
}

export function buildSnapshot(state: StudyState, theme: ThemePreference, now = new Date()): BackupSnapshot {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    deckId: state.deckId,
    preferences: { theme, mode: state.mode, topicId: state.topicId },
    progress: {
      bookmarkedQuestions: state.bookmarkedQuestions,
      reviewedTraps: state.reviewedTraps,
      bookmarkedTraps: state.bookmarkedTraps,
      challenges: Object.fromEntries(
        Object.entries(state.challenges).map(([id, c]) => [id, { status: c.status, hintsShown: c.hintsShown, solutionShown: c.solutionShown }]),
      ),
    },
  }
}

export type ParseResult = { ok: true; snapshot: BackupSnapshot } | { ok: false; error: string }

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

export function validateSnapshot(value: unknown): ParseResult {
  if (typeof value !== 'object' || value === null) return { ok: false, error: 'The file does not contain a backup object.' }
  const v = value as Record<string, unknown>
  if (v.app !== BACKUP_APP) return { ok: false, error: 'This file was not created by Mastery Studio.' }
  if (v.version !== BACKUP_VERSION) return { ok: false, error: `Backup version ${String(v.version)} is not supported. Expected version ${BACKUP_VERSION}.` }
  const progress = v.progress as Record<string, unknown> | undefined
  if (typeof v.deckId !== 'string' || typeof v.exportedAt !== 'string' || !progress) return { ok: false, error: 'The backup is missing its deck or progress section.' }
  if (!isStringArray(progress.bookmarkedQuestions) || !isStringArray(progress.reviewedTraps) || !isStringArray(progress.bookmarkedTraps)) {
    return { ok: false, error: 'The progress section is malformed.' }
  }
  return { ok: true, snapshot: value as BackupSnapshot }
}

export function parseBackupJson(text: string): ParseResult {
  try {
    return validateSnapshot(JSON.parse(text))
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' }
  }
}

/* Backup codes: "MS1." + base64url(JSON), grouped for readability. */
const CODE_PREFIX = 'MS1.'

function toBase64Url(text: string) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((b) => (binary += String.fromCharCode(b)))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(code: string) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(b64 + '==='.slice((b64.length + 3) % 4))
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
}

export function encodeBackupCode(snapshot: BackupSnapshot) {
  return CODE_PREFIX + toBase64Url(JSON.stringify(snapshot))
}

export function decodeBackupCode(input: string): ParseResult {
  const code = input.replace(/\s+/g, '')
  if (!code.startsWith(CODE_PREFIX)) return { ok: false, error: 'Backup codes start with “MS1.”. Check that the whole code was pasted.' }
  try {
    return validateSnapshot(JSON.parse(fromBase64Url(code.slice(CODE_PREFIX.length))))
  } catch {
    return { ok: false, error: 'The code is incomplete or damaged. Copy it again from the original device.' }
  }
}

export function downloadJson(snapshot: BackupSnapshot) {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `mastery-studio-backup-${snapshot.exportedAt.slice(0, 10)}.json`
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
