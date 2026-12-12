// The songs made in the browser. A song is a step function: a timer calls it for every sixteenth
// note a little ahead of time, and it decides which notes start at that step.
import { pick } from '../lib/random'
import { ensureRig, noise, tone, type NoiseOpts, type ToneOpts } from './engine'

type Song = { bpm: number; start?: () => void; step: (s: number, t: number, len: number) => void }

const STEPS_PER_BEAT = 4
const TICK_MS = 60
const LOOK_AHEAD = 0.25 // seconds of notes that are scheduled ahead of the clock
const FIRST_NOTE_IN = 0.08

let timer = 0
let step = 0
let nextT = 0
// where the wandering melodies (First light, Sakura) are on their scale
let walk = 4
// noise beds that play for the whole song and have to be stopped by hand
let held: AudioScheduledSourceNode[] = []

const mtof = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const musicOut = () => ensureRig().musicOut

// the same tone and noise as the click sounds, sent to the music output
const note = (opts: ToneOpts) => tone({ ...opts, out: musicOut() })
const hiss = (opts: NoiseOpts) => noise({ ...opts, out: musicOut() })

// a soft chord: two slightly detuned oscillators per note behind a low-pass filter
function pad(notes: number[], t: number, d: number, g: number, type: OscillatorType = 'sawtooth', lp = 900) {
  const { ctx } = ensureRig()
  notes.forEach((midi) => {
    const osc = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const level = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = lp
    osc.type = osc2.type = type
    osc.frequency.value = osc2.frequency.value = mtof(midi)
    osc2.detune.value = 9
    level.gain.setValueAtTime(0.0001, t)
    level.gain.linearRampToValueAtTime(g, t + d * 0.3)
    level.gain.linearRampToValueAtTime(g * 0.8, t + d * 0.7)
    level.gain.linearRampToValueAtTime(0.0001, t + d)
    osc.connect(level)
    osc2.connect(level)
    level.connect(filter)
    filter.connect(musicOut())
    osc.start(t)
    osc2.start(t)
    osc.stop(t + d + 0.1)
    osc2.stop(t + d + 0.1)
  })
}

// a quiet bed of filtered noise under the whole song (tape hiss, rain)
function bed(type: BiquadFilterType, frequency: number, gain: number, q?: number) {
  const { ctx, noiseBuf } = ensureRig()
  const source = ctx.createBufferSource()
  source.buffer = noiseBuf
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = frequency
  if (q !== undefined) filter.Q.value = q
  const level = ctx.createGain()
  level.gain.value = gain
  source.connect(filter)
  filter.connect(level)
  level.connect(musicOut())
  source.start()
  held.push(source)
}

const keyNote = (midi: number, t: number, g = 0.05, d = 1.6) => {
  note({ f: mtof(midi), t, d, g, a: 0.01 })
  note({ f: mtof(midi + 12), t, d: d * 0.5, g: g * 0.25, type: 'triangle', a: 0.01 })
}
const kick = (t: number, g = 0.22) => note({ f: 115, to: 42, t, d: 0.26, g })
const hat = (t: number, g = 0.03) => hiss({ t, d: 0.035, type: 'highpass', f: 7000, g })

// one step up or down a scale, never off either end
const wander = (scale: number[], moves: number[]) => {
  walk = Math.max(0, Math.min(scale.length - 1, walk + pick(moves)))
  return mtof(scale[walk])
}

// In every song s counts sixteenth notes from the start, t is when this step sounds
// and len is the length of one step in seconds. Chords are lists of MIDI notes.
const songs: Record<string, Song> = {
  late: {
    bpm: 72,
    start: () => bed('highpass', 5200, 0.006),
    step: (s, t) => {
      const chords = [
        [50, 53, 57, 60, 64],
        [43, 53, 57, 59, 64],
        [48, 52, 55, 59, 62],
        [45, 55, 59, 60, 64],
      ]
      const c = chords[Math.floor(s / 16) % 4]
      const b = s % 16
      if (b === 0 || b === 10) c.forEach((m, i) => keyNote(m, t + i * 0.018, 0.045))
      if (b === 0 || b === 8 || b === 11) kick(t)
      if (b === 4 || b === 12) hiss({ t, d: 0.13, f: 1800, g: 0.05 })
      if (b % 4 === 2) hat(t)
      if (b % 2 === 0 && Math.random() < 0.22) keyNote(pick(c.slice(2)) + 12, t, 0.035, 0.7)
    },
  },
  night: {
    bpm: 100,
    step: (s, t, len) => {
      const chords = [
        [45, 52, 57, 60, 64],
        [41, 48, 53, 57, 60],
        [48, 52, 55, 60, 64],
        [43, 50, 55, 59, 62],
      ]
      const c = chords[Math.floor(s / 16) % 4]
      const b = s % 16
      if (b === 0) pad(c.slice(0, 3), t, len * 16, 0.022)
      if (b % 2 === 0) {
        const up = [c[2], c[3], c[4], c[3] + 12, c[4], c[3], c[2] + 12, c[3]]
        note({ f: mtof(up[(b / 2) % 8]), t, d: 0.24, g: 0.04, type: 'sawtooth', lp: 1500 })
      }
      if (b % 4 === 0) kick(t, 0.2)
      if (b % 4 === 2) hat(t, 0.025)
    },
  },
  rain: {
    bpm: 60,
    start: () => bed('bandpass', 1400, 0.05, 0.4),
    step: (s, t, len) => {
      const chords = [
        [41, 48, 52, 57, 60],
        [45, 52, 55, 60, 64],
      ]
      if (s % 32 === 0) pad(chords[Math.floor(s / 32) % 2], t, len * 34, 0.03, 'triangle', 700)
      if (Math.random() < 0.11) note({ f: mtof(pick([72, 74, 76, 79, 81, 84])), t, d: 1.4, g: 0.03, a: 0.01 })
    },
  },
  light: {
    bpm: 84,
    step: (s, t, len) => {
      const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79]
      if (s % 32 === 0) pad([36, 43, 48], t, len * 33, 0.035, 'triangle', 600)
      if (s % 8 === 0) kick(t, 0.12)
      if (s % 2 === 0 && Math.random() < 0.7) {
        const f = wander(scale, [-2, -1, -1, 1, 1, 2])
        note({ f, t, d: 0.5, g: 0.05, type: 'triangle', a: 0.006 })
        note({ f, t: t + 0.36, d: 0.4, g: 0.018, type: 'triangle', a: 0.006 })
      }
    },
  },
  snow: {
    bpm: 66,
    step: (s, t, len) => {
      const chords = [
        [60, 64, 67],
        [59, 62, 67],
        [57, 60, 64],
        [57, 60, 65],
      ]
      const c = chords[Math.floor(s / 16) % 4]
      const b = s % 16
      if (b === 0) pad([c[0] - 12, c[2] - 12], t, len * 17, 0.022, 'sine', 800)
      if (b % 2 === 0) {
        const seq = [c[0] + 12, c[2] + 12, c[1] + 24, c[2] + 12, c[0] + 24, c[2] + 12, c[1] + 24, c[2] + 12]
        const m = seq[(b / 2) % 8]
        note({ f: mtof(m), t, d: 1.7, g: 0.05, a: 0.004 })
        note({ f: mtof(m + 12), t, d: 0.6, g: 0.012, type: 'triangle', a: 0.004 })
      }
    },
  },
  bloom: {
    bpm: 76,
    step: (s, t, len) => {
      const scale = [62, 63, 67, 69, 70, 74, 75, 79]
      if (s % 32 === 0) pad([38, 45], t, len * 33, 0.03, 'triangle', 500)
      if (s % 2 === 0 && Math.random() < 0.42) {
        const f = wander(scale, [-2, -1, 1, 1, 2])
        if (Math.random() < 0.3) note({ f: f * 1.06, t: t - 0.05, d: 0.08, g: 0.03, type: 'triangle', a: 0.003 })
        note({ f, t, d: 1.1, g: 0.065, type: 'triangle', a: 0.003 })
        hiss({ t, d: 0.015, f: 3000, g: 0.02 })
      }
    },
  },
  focus: {
    bpm: 60,
    step: (s, t, len) => {
      const chords = [
        [48, 55, 59, 62, 64],
        [45, 52, 55, 59, 60],
        [41, 48, 52, 55, 57],
        [43, 50, 52, 57, 59],
      ]
      const c = chords[Math.floor(s / 32) % 4]
      if (s % 32 === 0) pad(c, t, len * 36, 0.02, 'triangle', 750)
      if (s % 4 === 0 && Math.random() < 0.4) note({ f: mtof(pick(c.slice(2)) + 24), t, d: 2.2, g: 0.022, a: 0.02 })
    },
  },
  cafe: {
    bpm: 92,
    step: (s, t, len) => {
      const chords = [
        [50, 53, 57, 60],
        [43, 53, 59, 62],
        [48, 52, 55, 59],
        [45, 52, 55, 61],
      ]
      const bar = Math.floor(s / 16) % 4
      const c = chords[bar]
      const b = s % 16
      const swing = b % 4 === 2 ? len * 0.6 : 0
      if (b === 0 || b === 6 || b === 11) c.slice(1).forEach((m, i) => keyNote(m + 12, t + i * 0.012, 0.032, 0.9))
      if (b % 4 === 0) {
        const walkUp = [c[0], c[0] + 4, c[0] + 7, chords[(bar + 1) % 4][0] - 1]
        note({ f: mtof(walkUp[b / 4] - 12), t, d: 0.5, g: 0.16, a: 0.01 })
      }
      if (b % 4 === 0 || b % 4 === 2) {
        hiss({ t: t + swing, d: 0.07, type: 'highpass', f: 6000, g: b % 8 === 4 ? 0.035 : 0.018 })
      }
      if (b % 2 === 0 && Math.random() < 0.18) keyNote(pick(c) + 24, t + swing, 0.03, 0.6)
    },
  },
}

// starts the timer that keeps scheduling the song's next steps. An unknown id plays "Late shift".
export function startGenerated(id: string) {
  const { ctx } = ensureRig()
  const song = songs[id] ?? songs.late
  step = 0
  nextT = ctx.currentTime + FIRST_NOTE_IN
  song.start?.()
  const len = 60 / song.bpm / STEPS_PER_BEAT
  timer = window.setInterval(() => {
    while (nextT < ctx.currentTime + LOOK_AHEAD) {
      song.step(step, nextT, len)
      step++
      nextT += len
    }
  }, TICK_MS)
}

export function stopGenerated() {
  clearInterval(timer)
  timer = 0
  held.forEach((source) => {
    try {
      source.stop()
    } catch {
      // it was already stopped
    }
  })
  held = []
}
