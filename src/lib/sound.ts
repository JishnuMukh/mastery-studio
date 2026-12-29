/**
 * Short synthesised cues: no audio files, nothing until the learner turns
 * sound on. Correct answers climb a pentatonic scale as a run grows.
 */
let ctx: AudioContext | null = null
let enabled = false

export function setSoundEnabled(on: boolean) {
  enabled = on
}

function audio() {
  if (!enabled || typeof AudioContext === 'undefined') return null
  if (!ctx) {
    // Play alongside the learner's music instead of pausing it (Safari).
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'ambient'
    ctx = new AudioContext()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(ac: AudioContext, freq: number, at: number, length: number, gain: number, type: OscillatorType = 'triangle') {
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  const t = ac.currentTime + at
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(gain, t + 0.006)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(amp).connect(ac.destination)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

function knock(ac: AudioContext, at: number, gain: number, cutoff: number) {
  const length = 0.09
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  const amp = ac.createGain()
  amp.gain.value = gain
  src.connect(filter).connect(amp).connect(ac.destination)
  src.start(ac.currentTime + at)
}

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
const note = (step: number) => 392 * 2 ** (PENTATONIC[Math.min(step, PENTATONIC.length - 1)]! / 12)

export const sound = {
  correct(run: number) {
    const ac = audio()
    if (!ac) return
    navigator.vibrate?.(8)
    const step = Math.max(0, run - 1)
    knock(ac, 0, 0.12, 2400)
    tone(ac, note(step), 0.005, 0.22, 0.11)
    tone(ac, note(step + 2), 0.075, 0.3, 0.09)
  },
  wrong() {
    const ac = audio()
    if (!ac) return
    knock(ac, 0, 0.16, 500)
    tone(ac, 174, 0, 0.16, 0.07, 'sine')
  },
  tier() {
    const ac = audio()
    if (!ac) return
    ;[4, 6, 7, 9].forEach((s, i) => tone(ac, note(s), 0.1 + i * 0.055, 0.26, 0.07))
  },
  press() {
    const ac = audio()
    if (!ac) return
    navigator.vibrate?.(24)
    knock(ac, 0, 0.7, 700)
    tone(ac, 82, 0, 0.24, 0.3, 'sine')
  },
  reward() {
    const ac = audio()
    if (!ac) return
    ;[2, 4, 5, 7, 10].forEach((s, i) => tone(ac, note(s), i * 0.07, 0.5, 0.06))
  },
}
