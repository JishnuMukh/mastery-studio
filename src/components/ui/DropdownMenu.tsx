import * as DM from '@radix-ui/react-dropdown-menu'
import { Check } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export const Menu = DM.Root
export const MenuTrigger = DM.Trigger
export const MenuGroup = DM.Group
export const MenuRadioGroup = DM.RadioGroup

export function MenuContent({ className, sideOffset = 6, align = 'end', ...props }: ComponentProps<typeof DM.Content>) {
  return (
    <DM.Portal>
      <DM.Content
        sideOffset={sideOffset}
        align={align}
        collisionPadding={12}
        className={cn(
          'anim-pop z-50 min-w-56 overflow-hidden rounded-lg border border-line bg-surface-raised p-1 text-sm text-ink shadow-pop',
          className,
        )}
        {...props}
      />
    </DM.Portal>
  )
}

const itemBase =
  'relative flex cursor-default select-none items-center gap-2.5 rounded-md px-2 py-1.5 pointer-coarse:py-3 outline-none data-[highlighted]:bg-recessed data-[disabled]:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-muted'

export function MenuItem({ className, ...props }: ComponentProps<typeof DM.Item>) {
  return <DM.Item className={cn(itemBase, className)} {...props} />
}

export function MenuRadioItem({ className, children, ...props }: ComponentProps<typeof DM.RadioItem>) {
  return (
    <DM.RadioItem className={cn(itemBase, 'pr-8', className)} {...props}>
      {children}
      <DM.ItemIndicator className="absolute right-2 flex items-center">
        <Check aria-hidden />
      </DM.ItemIndicator>
    </DM.RadioItem>
  )
}

export function MenuLabel({ className, ...props }: ComponentProps<typeof DM.Label>) {
  return <DM.Label className={cn('px-2 pt-1.5 pb-1 text-xs font-medium text-ink-faint', className)} {...props} />
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof DM.Separator>) {
  return <DM.Separator className={cn('-mx-1 my-1 h-px bg-line', className)} {...props} />
}
