import * as RT from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

export const TooltipProvider = RT.Provider

interface TipProps {
  label: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  children: ReactNode
}

export function Tip({ label, side = 'bottom', children }: TipProps) {
  return (
    <RT.Root>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content
          side={side}
          sideOffset={6}
          className="anim-pop z-50 flex items-center gap-2 rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-fg shadow-pop"
        >
          {label}
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  )
}
