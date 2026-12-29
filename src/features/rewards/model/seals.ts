import type { TopicAccent } from '@/types/deck'

/**
 * Seals are the collection: 36 engraved rosettes, drawn from real curves the
 * way banknote and certificate patterns are. A seal is only ever earned by
 * studying, never bought, never lost, and never a duplicate until the set is
 * complete.
 */
export type Rarity = 'common' | 'fine' | 'rare' | 'gilt'
export type SealReason = 'goal' | 'quests' | 'level' | 'streak' | 'history'

export type Layer =
  /** r = cos(k·θ): `k` petals when odd, 2k when even. */
  | { curve: 'rose'; k: number; scale: number; copies: number; spread?: number }
  /** Epicycloid with k cusps; `pen` ≠ 1 gives the looped or smoothed trochoid. */
  | { curve: 'epi'; k: number; pen: number; scale: number; copies: number; spread?: number }
  /** Hypocycloid with k cusps. */
  | { curve: 'hypo'; k: number; pen: number; scale: number; copies: number; spread?: number }
  | { curve: 'lissajous'; a: number; b: number; scale: number; copies: number; spread?: number }
  | { curve: 'lemniscate'; scale: number; copies: number; spread?: number }
  | { curve: 'spiral'; turns: number; scale: number; copies: number; spread?: number }
  /** A ring whose radius waves `k` times. */
  | { curve: 'wave'; k: number; depth: number; scale: number; copies: number; spread?: number }

export interface SealDesign {
  id: string
  name: string
  rarity: Rarity
  /** Drawn in the first ink; `second` layers use the second. */
  layers: Layer[]
  second?: Layer[]
}

const rose = (k: number, scale: number, copies = 1, spread?: number): Layer => ({ curve: 'rose', k, scale, copies, spread })
const epi = (k: number, scale: number, copies = 1, pen = 1, spread?: number): Layer => ({ curve: 'epi', k, pen, scale, copies, spread })
const hypo = (k: number, scale: number, copies = 1, pen = 1, spread?: number): Layer => ({ curve: 'hypo', k, pen, scale, copies, spread })
const liss = (a: number, b: number, scale: number, copies = 1, spread?: number): Layer => ({ curve: 'lissajous', a, b, scale, copies, spread })
const lem = (scale: number, copies: number, spread?: number): Layer => ({ curve: 'lemniscate', scale, copies, spread })
const spiral = (turns: number, scale: number, copies: number): Layer => ({ curve: 'spiral', turns, scale, copies })
const wave = (k: number, depth: number, scale: number, copies = 1, spread?: number): Layer => ({ curve: 'wave', k, depth, scale, copies, spread })

export const SEALS: SealDesign[] = [
  { id: 'trefoil', name: 'Trefoil', rarity: 'common', layers: [rose(3, 0.94, 6, 40), wave(24, 0.05, 0.3)] },
  { id: 'cinquefoil', name: 'Cinquefoil', rarity: 'common', layers: [rose(5, 0.94, 5, 24), wave(20, 0.06, 0.26)] },
  { id: 'octofoil', name: 'Octofoil', rarity: 'common', layers: [rose(4, 0.94, 5, 26), wave(16, 0.05, 0.92)] },
  { id: 'cardioid', name: 'Cardioid', rarity: 'common', layers: [epi(1, 0.95, 14)] },
  { id: 'nephroid', name: 'Nephroid', rarity: 'common', layers: [epi(2, 0.95, 12, 1, 180)] },
  { id: 'deltoid', name: 'Deltoid', rarity: 'common', layers: [hypo(3, 0.95, 12, 1, 120)] },
  { id: 'astroid', name: 'Astroid', rarity: 'common', layers: [hypo(4, 0.96, 10, 1, 90)] },
  { id: 'pentacusp', name: 'Pentacusp', rarity: 'common', layers: [hypo(5, 0.96, 8, 1, 72), wave(30, 0.04, 0.3)] },
  { id: 'lemniscate', name: 'Lemniscate', rarity: 'common', layers: [lem(0.95, 12, 180)] },
  { id: 'lissajous', name: 'Lissajous', rarity: 'common', layers: [liss(3, 2, 0.68, 4, 90)] },
  { id: 'whorl', name: 'Whorl', rarity: 'common', layers: [spiral(0.6, 0.94, 18)] },
  { id: 'cycloid', name: 'Cycloid', rarity: 'common', layers: [epi(18, 0.94, 2, 1, 20), epi(9, 0.58, 3, 1, 40)] },
  { id: 'tidewheel', name: 'Tidewheel', rarity: 'common', layers: [wave(12, 0.12, 0.84, 6, 30), wave(12, 0.14, 0.44, 4, 30)] },
  { id: 'epicycle', name: 'Epicycle', rarity: 'common', layers: [epi(6, 0.94, 3, 2.2, 60)] },
  { id: 'hypocycle', name: 'Hypocycle', rarity: 'common', layers: [hypo(9, 0.94, 3, 2.6, 40)] },
  { id: 'compass', name: 'Compass', rarity: 'common', layers: [hypo(4, 0.96, 2, 1, 90), wave(48, 0.03, 0.62, 2, 7.5), hypo(4, 0.5, 3, 1, 90)] },
  { id: 'dial', name: 'Dial', rarity: 'common', layers: [wave(60, 0.05, 0.9, 2, 6), wave(12, 0.1, 0.6, 3, 30), rose(6, 0.4)] },
  { id: 'lattice', name: 'Lattice', rarity: 'common', layers: [liss(5, 4, 0.68, 2, 90)] },

  { id: 'rosace', name: 'Rosace', rarity: 'fine', layers: [rose(7, 0.94, 5, 25.7)], second: [epi(7, 0.5, 4, 1, 51)] },
  { id: 'meridian', name: 'Meridian', rarity: 'fine', layers: [lem(0.95, 18, 180)], second: [wave(36, 0.05, 0.72, 3, 10)] },
  { id: 'armilla', name: 'Armilla', rarity: 'fine', layers: [epi(2, 0.95, 16, 1, 180)], second: [hypo(6, 0.5, 6, 1, 60)] },
  { id: 'orrery', name: 'Orrery', rarity: 'fine', layers: [epi(5, 0.95, 4, 2.6, 72)], second: [epi(3, 0.45, 6, 1, 120)] },
  { id: 'helix', name: 'Helix', rarity: 'fine', layers: [wave(16, 0.16, 0.8, 8, 22.5)], second: [spiral(0.8, 0.52, 14)] },
  { id: 'crown', name: 'Crown', rarity: 'fine', layers: [hypo(8, 0.95, 6, 1.8, 45)], second: [rose(4, 0.46, 4, 45)] },
  { id: 'thistle', name: 'Thistle', rarity: 'fine', layers: [rose(9, 0.94, 4, 20)], second: [hypo(3, 0.52, 10, 1, 120)] },
  { id: 'anemone', name: 'Anemone', rarity: 'fine', layers: [epi(10, 0.94, 5, 3, 36)], second: [wave(20, 0.12, 0.34, 4, 18)] },
  { id: 'quadrant', name: 'Quadrant', rarity: 'fine', layers: [hypo(4, 0.96, 16, 1, 90)], second: [wave(8, 0.18, 0.4, 8, 45)] },
  { id: 'estuary', name: 'Estuary', rarity: 'fine', layers: [wave(9, 0.2, 0.76, 12, 40)], second: [lem(0.42, 8, 180)] },

  { id: 'equinox', name: 'Equinox', rarity: 'rare', layers: [epi(1, 0.95, 24), wave(72, 0.03, 0.92, 2, 5)], second: [rose(8, 0.62, 3, 22.5), wave(24, 0.08, 0.24, 3, 15)] },
  { id: 'solstice', name: 'Solstice', rarity: 'rare', layers: [hypo(12, 0.96, 6, 1, 30), hypo(12, 0.7, 6, 1.6, 30)], second: [epi(12, 0.5, 5, 1.8, 30)] },
  { id: 'corona', name: 'Corona', rarity: 'rare', layers: [epi(16, 0.95, 5, 4, 22.5)], second: [rose(11, 0.6, 3, 16), epi(1, 0.3, 10)] },
  { id: 'penumbra', name: 'Penumbra', rarity: 'rare', layers: [epi(1, 0.95, 36)], second: [epi(2, 0.52, 18, 1, 180)] },
  { id: 'aureole', name: 'Aureole', rarity: 'rare', layers: [rose(13, 0.95, 4, 13.8), wave(52, 0.05, 0.9, 2, 7)], second: [hypo(5, 0.52, 14, 1, 72)] },
  { id: 'zenith', name: 'Zenith', rarity: 'rare', layers: [hypo(7, 0.96, 12, 1, 51.4)], second: [epi(7, 0.58, 5, 2.4, 51.4), rose(7, 0.26, 2, 25.7)] },

  { id: 'magnum-opus', name: 'Magnum Opus', rarity: 'gilt', layers: [epi(1, 0.95, 40), wave(90, 0.04, 0.95, 3, 4)], second: [hypo(8, 0.66, 10, 1, 45), rose(12, 0.4, 3, 15)] },
  { id: 'laurea', name: 'Laurea', rarity: 'gilt', layers: [rose(17, 0.95, 4, 10.6), epi(24, 0.92, 3, 3.4, 15)], second: [lem(0.6, 20, 180), wave(30, 0.1, 0.26, 4, 12)] },
]

export const sealById = new Map(SEALS.map((s) => [s.id, s]))

export const RARITY_ODDS: Record<Rarity, number> = { common: 0.6, fine: 0.28, rare: 0.1, gilt: 0.02 }
/** After this many seals without a rare or gilt one, the next is at least rare. */
export const RARE_WITHIN = 10
export const SPARE_INK = 40
export const rarityLabel: Record<Rarity, string> = { common: 'Common', fine: 'Fine', rare: 'Rare', gilt: 'Gilt' }

export interface EarnedSeal {
  id: string
  at: number
  reason: SealReason
  accent: TopicAccent
  /** Name of the topic being studied when it was earned. */
  topic?: string
}

const ORDER: Rarity[] = ['common', 'fine', 'rare', 'gilt']

/** Chooses the next seal. Returns null when every design is already owned. */
export function rollSeal(owned: EarnedSeal[], random: () => number): SealDesign | null {
  const have = new Set(owned.map((s) => s.id))
  const left = (r: Rarity) => SEALS.filter((s) => s.rarity === r && !have.has(s.id))
  const lastRare = owned.findLastIndex((s) => ['rare', 'gilt'].includes(sealById.get(s.id)?.rarity ?? ''))
  const since = owned.length - 1 - lastRare

  let roll = random()
  let rarity: Rarity = 'common'
  for (const r of ORDER) {
    rarity = r
    roll -= RARITY_ODDS[r]
    if (roll < 0) break
  }
  if (since >= RARE_WITHIN - 1 && ORDER.indexOf(rarity) < 2) rarity = 'rare'

  // No duplicates: if that tier is complete, step up to a rarer one, then down.
  const from = ORDER.indexOf(rarity)
  const search = [...ORDER.slice(from), ...ORDER.slice(0, from).reverse()]
  for (const r of search) {
    const options = left(r)
    if (options.length) return options[Math.floor(random() * options.length)]!
  }
  return null
}

/* ---------- Drawing ---------- */

/** Points for one curve, scaled to fit a circle of radius `scale` × 100. */
function points(layer: Layer): [number, number][] {
  const out: [number, number][] = []
  const push = (n: number, end: number, f: (t: number) => [number, number]) => {
    for (let i = 0; i <= n; i++) out.push(f((i / n) * end))
  }
  const TAU = Math.PI * 2
  switch (layer.curve) {
    case 'rose':
      push(Math.max(160, layer.k * 44), TAU, (t) => [Math.cos(layer.k * t) * Math.cos(t), Math.cos(layer.k * t) * Math.sin(t)])
      break
    case 'epi': {
      const { k, pen } = layer
      push(Math.max(120, k * 40), TAU, (t) => [(k + 1) * Math.cos(t) - pen * Math.cos((k + 1) * t), (k + 1) * Math.sin(t) - pen * Math.sin((k + 1) * t)])
      break
    }
    case 'hypo': {
      const { k, pen } = layer
      push(Math.max(120, k * 40), TAU, (t) => [(k - 1) * Math.cos(t) + pen * Math.cos((k - 1) * t), (k - 1) * Math.sin(t) - pen * Math.sin((k - 1) * t)])
      break
    }
    case 'lissajous':
      push(360, TAU, (t) => [Math.sin(layer.a * t + Math.PI / 2), Math.sin(layer.b * t)])
      break
    case 'lemniscate':
      push(120, TAU, (t) => {
        const d = 1 + Math.sin(t) ** 2
        return [Math.cos(t) / d, (Math.sin(t) * Math.cos(t)) / d]
      })
      break
    case 'spiral':
      push(60, 1, (t) => [t * Math.cos(t * layer.turns * TAU), t * Math.sin(t * layer.turns * TAU)])
      break
    case 'wave':
      push(Math.max(160, layer.k * 14), TAU, (t) => {
        const r = 1 + layer.depth * Math.cos(layer.k * t)
        return [r * Math.cos(t), r * Math.sin(t)]
      })
      break
  }
  // Lissajous figures are square, so they scale by width; the rest by reach.
  const reach = layer.curve === 'lissajous' ? 1 : Math.max(...out.map(([x, y]) => Math.hypot(x, y)))
  const s = (layer.scale * 100) / reach
  return out.map(([x, y]) => [x * s, y * s])
}

export interface DrawnLayer {
  d: string
  rotations: number[]
}
const cache = new Map<string, { first: DrawnLayer[]; second: DrawnLayer[] }>()

export function drawSeal(design: SealDesign) {
  const hit = cache.get(design.id)
  if (hit) return hit
  const draw = (layers: Layer[] = []): DrawnLayer[] =>
    layers.map((l) => ({
      d: points(l).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''),
      rotations: Array.from({ length: l.copies }, (_, i) => +(((l.spread ?? 360) / l.copies) * i).toFixed(2)),
    }))
  const drawn = { first: draw(design.layers), second: draw(design.second) }
  cache.set(design.id, drawn)
  return drawn
}
