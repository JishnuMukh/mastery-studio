import { BookmarkPlus, CircleCheck, ListPlus, SearchX } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/Button'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'
import { ArenaActions } from './components/ArenaActions'
import { ArenaToolbar } from './components/ArenaToolbar'
import { QuestionMap } from './components/QuestionMap'
import { QuestionSheet } from './components/QuestionSheet'
import { SessionStrip } from './components/SessionStrip'
import { SessionSummary } from './components/SessionSummary'
import { useArenaKeyboard } from './hooks/useArenaKeyboard'
import { useArena } from './model/ArenaSessionProvider'

/** Keeps `?topic=` in the URL in step with the selected topic, both ways. */
function useTopicParam() {
  const [params, setParams] = useSearchParams()
  const { deck, state, setTopic } = useStudy()
  const param = params.get('topic')

  useEffect(() => {
    if (param && param !== state.topicId && (param === 'all' || deck.topics.some((t) => t.id === param))) setTopic(param)
    // Only react to the URL changing.
  }, [param])

  // Write to the URL only when the topic itself changes, never on mount,
  // so an incoming ?topic= link is applied rather than overwritten.
  const lastTopic = useRef(state.topicId)
  useEffect(() => {
    if (lastTopic.current === state.topicId) return
    lastTopic.current = state.topicId
    const want = state.topicId === 'all' ? null : state.topicId
    if (want !== param) setParams(want ? { topic: want } : {}, { replace: true })
  }, [state.topicId])
}

export function ArenaView() {
  const { deck, state, setMode, setTopic } = useStudy()
  const { openDeckEditor } = useDeckEditor()
  const { session, start, setVisible } = useArena()
  // The clock runs only while a question is actually on screen.
  useEffect(() => {
    const sync = () => setVisible(document.visibilityState === 'visible')
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      setVisible(false)
    }
  }, [setVisible, session.key])
  useTopicParam()
  useArenaKeyboard(true)

  // Each question, and the result, starts in view: scroll back up to the strip, never down to it.
  const strip = useRef<HTMLDivElement>(null)
  const place = `${session.key}|${session.index}|${session.completedAt !== null}`
  const lastPlace = useRef(place)
  useLayoutEffect(() => {
    if (lastPlace.current === place) return
    lastPlace.current = place
    const top = strip.current ? strip.current.getBoundingClientRect().top + window.scrollY - 56 : 0
    // Always called, so a smooth scroll still running for the last answer stops here.
    window.scrollTo({ top: Math.min(window.scrollY, Math.max(top, 0)), behavior: 'instant' })
  }, [place])

  const empty = session.questionIds.length === 0
  const done = session.completedAt !== null

  return (
    <div data-arena className="flex flex-1 flex-col">
      <ArenaToolbar key={session.key} />
      {empty ? (
        <div className="border-t border-line">
          {deck.questions.length === 0 ? (
            <EmptyState
              className="py-20"
              icon={<ListPlus />}
              title={`${deck.shortTitle} has no questions yet`}
              body="Write questions here, or paste a batch in Markdown or JSON. Any subject works; questions can have 2 to 6 options."
              action={
                <>
                  <Button variant="primary" onClick={() => openDeckEditor('questions')}>
                    Add a question
                  </Button>
                  <Button onClick={() => openDeckEditor('import')}>Paste from text</Button>
                </>
              }
            />
          ) : state.mode === 'review' ? (
            <EmptyState
              className="py-20"
              icon={<BookmarkPlus />}
              title="No bookmarked questions here yet"
              body="Press B on any question to bookmark it, and it will be waiting here."
              action={
                <Button variant="primary" onClick={() => setMode('practice')}>
                  Practise instead
                </Button>
              }
            />
          ) : state.mode === 'slips' ? (
            <EmptyState
              className="py-20"
              icon={<CircleCheck />}
              title="Nothing to fix"
              body="Every question you have answered, you last got right. Misses show up here as soon as you make them."
              action={
                <Button variant="primary" onClick={() => start({ mode: 'daily' })}>
                  Do a daily set
                </Button>
              }
            />
          ) : state.mode === 'daily' && deck.questions.some((q) => state.topicId === 'all' || q.topicId === state.topicId) ? (
            <EmptyState
              className="py-20"
              icon={<CircleCheck />}
              title="Nothing left for today"
              body="You have answered everything here correctly today. Come back tomorrow, or walk through it all again in Practice."
              action={
                <Button variant="primary" onClick={() => setMode('practice')}>
                  Open Practice
                </Button>
              }
            />
          ) : (
            <EmptyState
              className="py-20"
              icon={<SearchX />}
              title="This topic has no questions yet"
              body="Choose another topic, or practise every topic in the deck at once."
              action={<Button onClick={() => setTopic('all')}>Practise all topics</Button>}
            />
          )}
        </div>
      ) : (
        <>
          <div ref={strip} aria-hidden />
          <SessionStrip />
          <div className="mx-auto flex w-full max-w-[76rem] flex-1 gap-12 px-4 pt-8 pb-28 sm:pt-10 md:pb-16 lg:px-10">
            <div className="min-w-0 flex-1">
              <div className="mx-auto max-w-[47rem]">{done ? <SessionSummary /> : <QuestionSheet />}</div>
            </div>
            <aside aria-label="Session overview" className="sticky top-[8.5rem] hidden w-56 shrink-0 self-start xl:block">
              <QuestionMap />
            </aside>
          </div>
          {done ? null : <ArenaActions layout="bar" />}
        </>
      )}
    </div>
  )
}
