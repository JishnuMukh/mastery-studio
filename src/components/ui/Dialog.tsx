import * as RD from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const Dialog = RD.Root
export const DialogTrigger = RD.Trigger
export const DialogClose = RD.Close

interface DialogContentProps extends Omit<ComponentProps<typeof RD.Content>, 'title'> {
  title: ReactNode
  description?: ReactNode
  hideHeader?: boolean
  /** `top` anchors the panel high on the screen, as command palettes are. */
  placement?: 'center' | 'top'
}

export function DialogContent({ title, description, hideHeader, placement = 'center', className, children, ...props }: DialogContentProps) {
  return (
    <RD.Portal>
      <RD.Overlay className="anim-overlay fixed inset-0 z-40 bg-[oklch(0.2_0.01_70/0.4)] dark:bg-[oklch(0.05_0_0/0.6)]" />
      <RD.Content
        className={cn(
          'fixed left-1/2 z-50 flex w-[calc(100vw-24px)] max-w-lg flex-col',
          placement === 'center' ? 'anim-dialog top-1/2 max-h-[min(88dvh,720px)] -translate-x-1/2 -translate-y-1/2' : 'anim-dialog-top top-[max(12px,12vh)] max-h-[76dvh] -translate-x-1/2',
          'overflow-hidden overscroll-contain rounded-xl border border-line bg-surface-raised text-ink shadow-pop focus:outline-none',
          className,
        )}
        {...props}
      >
        {hideHeader ? (
          <>
            <RD.Title className="sr-only">{title}</RD.Title>
            {description ? <RD.Description className="sr-only">{description}</RD.Description> : null}
          </>
        ) : (
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 pt-4 pb-3.5">
            <div className="min-w-0">
              <RD.Title className="text-[15px] font-semibold tracking-[-0.01em]">{title}</RD.Title>
              {description ? <RD.Description className="mt-0.5 text-[13px] text-ink-muted">{description}</RD.Description> : null}
            </div>
            <RD.Close
              aria-label="Close"
              className="-mr-1.5 grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-recessed hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </RD.Close>
          </header>
        )}
        {children}
      </RD.Content>
    </RD.Portal>
  )
}
