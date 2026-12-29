import { Check, MoonStar } from 'lucide-react'
import { shiftDay } from '@/lib/day'
import { cn } from '@/lib/cn'
import { useRewards } from '../RewardsProvider'

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
const longDay = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
const toDate = (key: string) => new Date(`${key}T12:00`)

/** The last seven days, ending today. */
export function StreakWeek({ className, compact }: { className?: string; compact?: boolean }) {
  const { state, today } = useRewards()
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))
  return (
    <ol className={cn('grid grid-cols-7', compact ? 'gap-1' : 'gap-1.5', className)}>
      {days.map((day) => {
        const studied = state.days[day]?.counted ?? false
        const rested = state.rested.includes(day)
        const isToday = day === today
        return (
          <li key={day} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                'grid aspect-square w-full place-items-center rounded-full border',
                compact ? 'max-w-5 [&_svg]:size-2.5' : 'max-w-9 [&_svg]:size-4',
                studied ? 'border-pigment bg-pigment text-pigment-fg' : rested ? 'border-pigment-line bg-pigment-soft text-pigment' : isToday ? 'border-dashed border-pigment' : 'border-line',
              )}
            >
              {studied ? <Check strokeWidth={3} aria-hidden /> : rested ? <MoonStar aria-hidden /> : null}
              <span className="sr-only">
                {longDay.format(toDate(day))}: {studied ? 'studied' : rested ? 'rest day' : isToday ? 'not yet' : 'no study'}
              </span>
            </span>
            {compact ? null : (
              <span className={cn('text-[0.6875rem]', isToday ? 'font-semibold text-ink' : 'text-ink-muted')} aria-hidden>
                {weekday.format(toDate(day))}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
