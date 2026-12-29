import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface EmptyStateProps {
  title: string
  body: ReactNode
  action?: ReactNode
  icon?: ReactNode
  className?: string
}

export function EmptyState({ title, body, action, icon, className }: EmptyStateProps) {
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center px-6 py-14 text-center', className)}>
      {icon ? <div className="mb-4 grid size-11 place-items-center rounded-full border border-line bg-recessed text-ink-muted [&_svg]:size-5">{icon}</div> : null}
      <h2 className="text-[0.9375rem] font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 text-sm text-ink-muted">{body}</p>
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  )
}
