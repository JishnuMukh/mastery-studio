const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 })
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const longDate = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' })

export const formatPercent = (value: number) => percent.format(value)
/** Date-only ISO strings ("2026-12-03") are calendar days, not UTC instants. */
const parseDay = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso))

export const formatShortDate = (iso: string) => shortDate.format(parseDay(iso))
export const formatLongDate = (iso: string) => longDate.format(parseDay(iso))

/** 75_000 → "01:15"; long sessions roll into hours. */
export function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function formatMinutes(minutes: number) {
  if (minutes > 0 && minutes < 1) return '<1 min'
  const total = Math.round(minutes)
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export function daysUntil(iso: string, now = new Date()) {
  const ms = parseDay(iso).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)
  return Math.round(ms / 86_400_000)
}

export const pad2 = (n: number) => String(n).padStart(2, '0')

/** Keeps short math expressions together: "x = 2" never breaks after "x". */
export function typeset(text: string) {
  return text.replace(/ ([=<>≤≥+−×÷⇒→]) /g, '\u00a0$1\u00a0').replace(/ (\d+)([.?)]?)$/g, '\u00a0$1$2')
}
