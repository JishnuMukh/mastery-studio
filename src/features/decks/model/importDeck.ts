import { detectFormat, parseMarkdownDeck } from './markdown'
import { normalizeDeck, type NormalizeOptions, type NormalizeResult } from './normalize'

export type SourceFormat = 'json' | 'markdown'

/** Parses pasted or uploaded deck text (JSON or Markdown) into a validated deck. */
export function importDeckText(source: string, options: NormalizeOptions & { format?: SourceFormat }): NormalizeResult & { format: SourceFormat } {
  const format = options.format ?? detectFormat(source)
  if (!source.trim()) return { deck: null, errors: [{ where: 'Input', message: 'Paste a deck or choose a file first.' }], warnings: [], format }
  if (format === 'json') {
    let data: unknown
    try {
      data = JSON.parse(source)
    } catch (e) {
      const detail = e instanceof Error ? e.message.replace(/^JSON\.parse: /, '') : ''
      return { deck: null, errors: [{ where: 'JSON', message: `This is not valid JSON${detail ? ` (${detail})` : ''}.` }], warnings: [], format }
    }
    // Accept a full app backup by importing its decks? No: backups go through Restore.
    if (typeof data === 'object' && data !== null && (data as Record<string, unknown>).app === 'mastery-studio') {
      return { deck: null, errors: [{ where: 'File', message: 'This is a Mastery Studio backup. Use Backup & restore → Restore to load it.' }], warnings: [], format }
    }
    return { ...normalizeDeck(data, options), format }
  }
  return { ...normalizeDeck(parseMarkdownDeck(source), options), format }
}
