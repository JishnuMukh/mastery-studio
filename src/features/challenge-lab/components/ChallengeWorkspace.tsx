import { ArrowLeft, Eye, Lightbulb, Lock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { CodeView } from '@/components/shared/CodeView'
import { DifficultyMark } from '@/components/shared/DifficultyMark'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { cn } from '@/lib/cn'
import type { Challenge } from '@/types/deck'
import type { SelfGrade } from '@/types/progress'
import { ChallengeStatusIcon, statusLabel } from './ChallengeStatusIcon'
import { ScratchEditor } from './ScratchEditor'

/** The same for every grade, so there is nothing to gain from flattering yourself. */
const LAB_INK = 40
/** Characters of your own work before a grade counts. */
const REAL_ATTEMPT = 40

type PanelTab = 'scratch' | 'expected' | 'solution'

export function ChallengeWorkspace({ challenge, onBack }: { challenge: Challenge; onBack: () => void }) {
  const { deck, topicById, challengeProgress, updateChallenge } = useStudy()
  const { state: rewards, record } = useRewards()
  const notify = useToast()
  const topic = topicById(challenge.topicId)
  const progress = challengeProgress(challenge.id)
  const [tab, setTab] = useState<PanelTab>('scratch')
  const draft = progress.draft ?? challenge.starter

  // Tabs for content the challenge doesn't have are left out.
  const tabs = (
    [
      { id: 'scratch', label: challenge.kind === 'code' ? 'Scratchpad' : 'Working' },
      challenge.expected.trim() ? { id: 'expected', label: challenge.kind === 'code' ? 'Expected output' : 'What a good answer shows' } : null,
      challenge.solution.trim() ? { id: 'solution', label: challenge.kind === 'code' ? 'Reference solution' : 'Model answer' } : null,
    ] as ({ id: PanelTab; label: string } | null)[]
  ).filter((t): t is { id: PanelTab; label: string } => t !== null)

  const key = `lab:${deck.id}:${challenge.id}`
  const paid = rewards.claimed.includes(key)
  const attempted = draft !== challenge.starter && draft.trim().length - challenge.starter.trim().length >= REAL_ATTEMPT

  function grade(g: SelfGrade) {
    updateChallenge(challenge.id, { status: g })
    if (paid || !attempted) return
    record({ type: 'lab', key, ink: LAB_INK }, topic)
    notify(`Attempt graded: +${LAB_INK} ink`, 'reward')
  }

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]', topic && `accent-${topic.accent}`)}>
      {/* Brief */}
      <section aria-labelledby="challenge-title" className="min-w-0 overflow-y-auto border-line px-5 py-6 sm:px-8 xl:border-r">
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink-muted hover:text-ink lg:hidden">
          <ArrowLeft className="size-4" aria-hidden />
          All challenges
        </button>
        <div className="flex items-center gap-3">
          {topic ? <TopicEmblem topic={topic} size={34} /> : null}
          <div className="min-w-0 text-xs text-ink-muted">
            <p className="truncate text-[0.8125rem] font-semibold text-accent-ink">{topic?.name}</p>
            <div className="flex items-center gap-3">
              <DifficultyMark difficulty={challenge.difficulty} />
              <span className="tabular">About {challenge.estimatedMinutes} min</span>
            </div>
          </div>
        </div>
        <h2 id="challenge-title" className="mt-6 font-serif text-[1.85rem] leading-[1.2] tracking-[-0.01em]" style={{ fontVariationSettings: '"opsz" 48' }}>
          {challenge.title}
        </h2>
        <p className="mt-4 max-w-[62ch] font-serif text-[1.08rem] leading-[1.65] whitespace-pre-line text-ink">{challenge.prompt}</p>

        {challenge.requirements.length ? (
          <>
            <h3 className="mt-7 text-[0.8125rem] font-semibold">Requirements</h3>
            <ul className="mt-2.5 space-y-2">
              {challenge.requirements.map((r) => (
                <li key={r} className="flex gap-2.5 text-sm text-ink">
                  <span className="mt-[7px] size-1.5 shrink-0 rotate-45 bg-accent" aria-hidden />
                  {r}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {challenge.hints.length ? <HintStack challenge={challenge} shown={progress.hintsShown} onReveal={() => updateChallenge(challenge.id, { hintsShown: progress.hintsShown + 1, status: progress.status === 'not-started' ? 'in-progress' : progress.status })} /> : null}

        <section aria-labelledby="grade-heading" className="mt-8 border-t border-line pt-6">
          <div className="flex items-center justify-between gap-3">
            <h3 id="grade-heading" className="text-[0.8125rem] font-semibold">
              Grade your attempt
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <ChallengeStatusIcon status={progress.status} className="size-3.5" />
              {statusLabel[progress.status]}
            </span>
          </div>
          <p className="mt-1 text-[0.8125rem] text-ink-muted">Compare your work with the expected result, then be honest. {paid ? 'You have earned the ink for this one.' : `Your first graded attempt earns ${LAB_INK} ink, whichever grade you give${attempted ? '' : '. Write your own answer first'}.`}</p>
          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Self grade">
            {(
              [
                ['needs-work', 'Needs work'],
                ['partial', 'Partly there'],
                ['solid', 'Solid'],
              ] as [SelfGrade, string][]
            ).map(([value, label]) => {
              const active = progress.status === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => grade(value)}
                  className={cn(
                    'flex h-11 items-center justify-center gap-2 rounded-md border text-[0.8125rem] font-medium transition-[border-color,background-color,transform] active:scale-[0.98]',
                    active ? 'border-ink bg-surface-raised text-ink shadow-[0_0_0_1px_var(--ink)]' : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink',
                  )}
                >
                  <ChallengeStatusIcon status={value} className="size-3.5" />
                  {label}
                </button>
              )
            })}
          </div>
        </section>
      </section>

      {/* Editor */}
      <section aria-label="Workspace" className="flex min-h-[26rem] min-w-0 flex-col border-t border-line xl:min-h-0 xl:border-t-0">
        <div role="tablist" aria-label="Workspace panels" className="flex h-11 shrink-0 items-end gap-1 overflow-x-auto border-b border-editor-line bg-editor-gutter px-2 scrollbar-none">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={cn(
                'relative h-9 shrink-0 rounded-t-md px-3 text-[0.78125rem] font-medium whitespace-nowrap transition-colors',
                tab === t.id ? 'bg-editor text-editor-ink' : 'text-editor-faint hover:text-editor-ink',
              )}
            >
              {t.label}
              {t.id === 'solution' && !progress.solutionShown ? <Lock className="ml-1.5 inline size-3" aria-label="locked" /> : null}
            </button>
          ))}
        </div>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex min-h-0 flex-1 flex-col bg-editor">
          {tab === 'scratch' ? (
            <ScratchEditor
              key={challenge.id}
              value={draft}
              language={challenge.language}
              label={`${challenge.title} scratchpad`}
              onChange={(v) => updateChallenge(challenge.id, { draft: v, status: progress.status === 'not-started' ? 'in-progress' : progress.status })}
              onReset={() => updateChallenge(challenge.id, { draft: challenge.starter })}
            />
          ) : null}
          {tab === 'expected' ? (
            <div className="flex-1 overflow-auto p-4">
              <p className="mb-2 text-[0.71875rem] font-medium text-editor-faint">{challenge.kind === 'code' ? 'Running the starter calls should print' : 'Checklist'}</p>
              <pre className={cn('rounded-md border border-editor-line bg-editor-gutter p-4 text-[0.8125rem] leading-[1.7] whitespace-pre-wrap text-editor-ink', challenge.kind === 'code' ? 'font-mono' : 'font-sans')}>
                {challenge.expected}
              </pre>
            </div>
          ) : null}
          {tab === 'solution' ? (
            progress.solutionShown ? (
              <div className="flex-1 overflow-auto p-4">
                {challenge.kind === 'code' ? (
                  <CodeView code={challenge.solution} language={challenge.language} className="border-editor-line" />
                ) : (
                  <div className="rounded-md border border-editor-line bg-editor-gutter p-5 font-serif text-[1.02rem] leading-[1.7] whitespace-pre-wrap text-editor-ink">{challenge.solution}</div>
                )}
              </div>
            ) : (
              <div className="grid flex-1 place-items-center p-8 text-center">
                <div className="max-w-xs">
                  <Lock className="mx-auto size-5 text-editor-faint" aria-hidden />
                  <p className="mt-3 text-sm font-medium text-editor-ink">Solution hidden</p>
                  <p className="mt-1 text-[0.8125rem] text-editor-faint">Make a real attempt first. Revealing it is noted alongside your self-grade.</p>
                  <Button
                    className="mt-4 border-editor-line bg-editor-gutter text-editor-ink shadow-none hover:border-editor-faint hover:bg-editor-line"
                    onClick={() => updateChallenge(challenge.id, { solutionShown: true, status: progress.status === 'not-started' ? 'in-progress' : progress.status })}
                  >
                    <Eye aria-hidden />
                    Reveal reference solution
                  </Button>
                </div>
              </div>
            )
          ) : null}
        </div>
      </section>
    </div>
  )
}

function HintStack({ challenge, shown, onReveal }: { challenge: Challenge; shown: number; onReveal: () => void }) {
  const total = challenge.hints.length
  return (
    <section aria-labelledby="hints-heading" className="mt-8">
      <div className="flex items-center justify-between">
        <h3 id="hints-heading" className="text-[0.8125rem] font-semibold">
          Hints
        </h3>
        <span className="text-xs text-ink-muted tabular">
          {shown} of {total} shown
        </span>
      </div>
      <ol className="mt-3 space-y-2" aria-live="polite">
        <AnimatePresence initial={false}>
          {challenge.hints.slice(0, shown).map((h, i) => (
            <motion.li
              key={h}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.22, ease: [0.25, 1, 0.5, 1] }}
              className="overflow-hidden"
            >
              <div className="flex gap-3 rounded-lg border border-line bg-surface px-3.5 py-3 text-sm">
                <span className="font-mono text-xs leading-5 text-ink-faint tabular">{i + 1}</span>
                <p className="text-ink">{h}</p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {shown < total ? (
        <Button size="sm" className="mt-3" onClick={onReveal}>
          <Lightbulb aria-hidden />
          {shown === 0 ? 'Show first hint' : `Show hint ${shown + 1}`}
        </Button>
      ) : (
        <p className="mt-3 text-xs text-ink-faint">All hints shown.</p>
      )}
    </section>
  )
}
