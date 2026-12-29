import { CalendarCheck2, Crosshair, FlaskConical, Radar, Stamp, TriangleAlert, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: LucideIcon
  description: string
  /** Left out of the phone tab bar; reached from the ink counter instead. */
  desktopOnly?: boolean
}

export const navItems: NavItem[] = [
  { to: '/today', label: 'Today', shortLabel: 'Today', icon: CalendarCheck2, description: 'Your daily set, streak and quests' },
  { to: '/arena', label: 'Practice Arena', shortLabel: 'Arena', icon: Crosshair, description: 'Timed multiple-choice practice' },
  { to: '/challenges', label: 'Challenge Lab', shortLabel: 'Lab', icon: FlaskConical, description: 'Open-ended problems with hints' },
  { to: '/mastery', label: 'Mastery Radar', shortLabel: 'Radar', icon: Radar, description: 'Accuracy, pace and weak spots' },
  { to: '/traps', label: 'Trap Sheet', shortLabel: 'Traps', icon: TriangleAlert, description: 'Common misconceptions to revise' },
  { to: '/collection', label: 'Collection', shortLabel: 'Seals', icon: Stamp, description: 'Seals, ink colours and records', desktopOnly: true },
]
