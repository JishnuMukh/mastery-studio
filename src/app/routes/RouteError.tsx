import { TriangleAlert } from 'lucide-react'
import { useRouteError } from 'react-router'
import { EmptyState } from '@/components/shared/EmptyState'

export function RouteError() {
  const error = useRouteError()
  const message = error instanceof Error ? error.message : 'An unexpected error stopped this view from loading.'
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas text-ink">
      <EmptyState
        icon={<TriangleAlert />}
        title="Something went wrong"
        body={`This screen stopped working. Your decks and answers are saved, so reload to carry on. (${message.replace(/\.$/, '')})`}
        action={
          <button type="button" onClick={() => window.location.reload()} className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-sm font-medium text-primary-fg">
            Reload page
          </button>
        }
      />
    </div>
  )
}
