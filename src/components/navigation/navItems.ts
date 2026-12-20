import { Crosshair, FlaskConical, Radar, TriangleAlert, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: LucideIcon
  description: string
}

export const navItems: NavItem[] = [
  { to: '/arena', label: 'Practice Arena', shortLabel: 'Arena', icon: Crosshair, description: 'Timed multiple-choice practice' },
  { to: '/challenges', label: 'Challenge Lab', shortLabel: 'Lab', icon: FlaskConical, description: 'Open-ended problems with hints' },
  { to: '/mastery', label: 'Mastery Radar', shortLabel: 'Radar', icon: Radar, description: 'Accuracy, pace and weak spots' },
  { to: '/traps', label: 'Trap Sheet', shortLabel: 'Traps', icon: TriangleAlert, description: 'Common misconceptions to revise' },
]
