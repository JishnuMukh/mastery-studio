import { ArchiveRestore, FilePlus2, FileUp, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useLibrary } from '@/app/providers/StudyProvider'
import { BrandMark } from '@/components/shared/BrandMark'
import { ThemeMenu } from '@/components/navigation/UtilityMenus'
import { useBackup } from '@/features/backups/BackupProvider'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'

const SAMPLE = `# Your course – final
Exam: 2027-05-30

## A topic
### A question you want to remember?
- [ ] A tempting wrong answer
- [x] The right answer
- [ ] Another wrong answer
Explanation: Why it's right.`

/** First run, or after every deck is deleted: nothing to study until a deck exists. */
export function Welcome() {
  const { openNewDeck } = useDeckEditor()
  const backup = useBackup()
  const { persistent } = useLibrary()

  const actions: { icon: LucideIcon; title: string; body: string; onClick: () => void; primary?: boolean }[] = [
    { icon: FileUp, title: 'Paste or import a deck', body: 'Markdown or JSON, from your notes, a classmate or an AI tool.', onClick: () => openNewDeck('import'), primary: true },
    { icon: FilePlus2, title: 'Create a deck here', body: 'Name it, list your topics, then write questions as you revise.', onClick: () => openNewDeck('create') },
    { icon: ArchiveRestore, title: 'Restore a backup', body: 'Bring decks and progress over from another browser.', onClick: () => backup.open('import') },
  ]

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-4 sm:px-8">
        <span className="flex items-center gap-2.5 text-[0.9375rem] font-semibold tracking-[-0.01em]">
          <BrandMark size={26} />
          Mastery Studio
        </span>
        <ThemeMenu />
      </header>
      <main id="main" className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 1, 0.5, 1] } }}>
          <h1 className="font-serif text-[2.6rem] leading-[1.05] tracking-[-0.02em] text-balance sm:text-[3.4rem]" style={{ fontVariationSettings: '"opsz" 72' }}>
            Practise for any exam, <span className="text-ink-muted italic">with your own material.</span>
          </h1>
          <p className="mt-4 max-w-[46ch] text-[0.9375rem] text-ink-muted">
            Add a deck of questions for whatever you&rsquo;re studying. Mastery Studio tracks what you get right, how fast you are and which topics need work.
          </p>
          <ul className="mt-8 space-y-2.5">
            {actions.map(({ icon: Icon, title, body, onClick, primary }) => (
              <li key={title}>
                <button
                  type="button"
                  onClick={onClick}
                  className={
                    primary
                      ? 'group flex w-full items-center gap-4 rounded-xl bg-primary px-4 py-3.5 text-left text-primary-fg transition-colors hover:bg-primary-hover'
                      : 'group flex w-full items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-line-strong hover:bg-surface-raised'
                  }
                >
                  <Icon className={primary ? 'size-5 shrink-0' : 'size-5 shrink-0 text-ink-muted group-hover:text-ink'} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[0.9375rem] font-semibold">{title}</span>
                    <span className={primary ? 'block text-[0.8125rem] opacity-75' : 'block text-[0.8125rem] text-ink-muted'}>{body}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-ink-faint">
            {persistent
              ? 'Everything is stored in this browser. Nothing is uploaded.'
              : 'This browser is blocking on-device storage, so decks will be lost when you close the tab. Use a normal window, or export a backup before leaving.'}
          </p>
        </motion.section>

        <motion.figure
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { delay: 0.08, duration: 0.35, ease: [0.25, 1, 0.5, 1] } }}
          className="hidden overflow-hidden rounded-xl border border-editor-line bg-editor text-editor-ink shadow-pop sm:block"
        >
          <figcaption className="flex items-center justify-between border-b border-editor-line bg-editor-gutter px-4 py-2 text-[0.71875rem] text-editor-faint">
            <span className="font-medium text-editor-ink">deck.md</span>
            <span>A whole deck can be this short</span>
          </figcaption>
          <pre className="overflow-x-auto px-4 py-4 font-mono text-[0.78125rem] leading-[1.75] whitespace-pre-wrap">
            {SAMPLE.split('\n').map((line, i) => (
              <span key={i} className={line.startsWith('#') ? 'block text-[oklch(0.82_0.12_78)]' : line.includes('[x]') ? 'block text-[oklch(0.8_0.12_150)]' : 'block'}>
                {line || ' '}
              </span>
            ))}
          </pre>
        </motion.figure>
      </main>
    </div>
  )
}
