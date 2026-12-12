// The WebAudio side: one AudioContext, an output for click sounds, an output for generated music
// (with a little room around it), and the two building blocks every sound is made of, a tone and
// a burst of filtered noise.

export type Rig = { ctx: AudioContext; sfxOut: GainNode; musicOut: GainNode; noiseBuf: AudioBuffer }

const SFX_LEVEL = 0.9
const ROOM_SECONDS = 2.4
const ROOM_DECAY = 2.6
const ROOM_LEVEL = 0.38
const NOISE_SECONDS = 2
const SILENT = 0.0001 // an exponential ramp cannot reach zero, so "silent" is this

let rig: Rig | null = null

// null until the visitor first turns sound on
export const getRig = () => rig

type WithWebkit = Window & { webkitAudioContext?: typeof AudioContext }

function whiteNoise(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

// a little room around the music so it does not sound dry
function addRoom(ctx: AudioContext, musicOut: GainNode) {
  const length = ctx.sampleRate * ROOM_SECONDS
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** ROOM_DECAY
  }
  const room = ctx.createConvolver()
  room.buffer = impulse
  const wet = ctx.createGain()
  wet.gain.value = ROOM_LEVEL
  musicOut.connect(room)
  room.connect(wet)
  wet.connect(ctx.destination)
}

function build(): Rig {
  const AudioCtor = window.AudioContext || (window as WithWebkit).webkitAudioContext
  const ctx = new AudioCtor()
  const sfxOut = ctx.createGain()
  sfxOut.gain.value = SFX_LEVEL
  sfxOut.connect(ctx.destination)
  const musicOut = ctx.createGain()
  musicOut.gain.value = 0
  musicOut.connect(ctx.destination)
  addRoom(ctx, musicOut)
  return { ctx, sfxOut, musicOut, noiseBuf: whiteNoise(ctx, NOISE_SECONDS) }
}

// makes the audio graph on first use and gives it back
export function ensureRig(): Rig {
  rig ??= build()
  return rig
}

// the audio clock, for sounds that start a little later than "now"
export const audioNow = () => rig?.ctx.currentTime ?? 0

// f: frequency (sliding to `to` if given), t: start time, d: length, g: loudness, a: attack,
// lp: an optional low-pass filter, out: where it plays (the click output unless told otherwise)
export type ToneOpts = {
  f: number
  to?: number
  t?: number
  d?: number
  type?: OscillatorType
  g?: number
  a?: number
  out?: AudioNode
  lp?: number
  detune?: number
}
export function tone({ f, to, t, d = 0.1, type = 'sine', g = 0.2, a = 0.005, out, lp, detune = 0 }: ToneOpts) {
  if (!rig) return
  const { ctx, sfxOut } = rig
  const t0 = t ?? ctx.currentTime
  const osc = ctx.createOscillator()
  const level = ctx.createGain()
  osc.type = type
  osc.detune.value = detune
  osc.frequency.setValueAtTime(f, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + d)
  level.gain.setValueAtTime(SILENT, t0)
  level.gain.linearRampToValueAtTime(g, t0 + a)
  level.gain.exponentialRampToValueAtTime(SILENT, t0 + Math.max(d, a + 0.01))
  let tail: AudioNode = level
  if (lp) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = lp
    level.connect(filter)
    tail = filter
  }
  osc.connect(level)
  tail.connect(out ?? sfxOut)
  osc.start(t0)
  osc.stop(t0 + d + 0.05)
}

// f: filter frequency (sliding to `to` if given), q: how narrow the filter is. The rest as in tone.
export type NoiseOpts = {
  t?: number
  d?: number
  g?: number
  type?: BiquadFilterType
  f?: number
  q?: number
  out?: AudioNode
  to?: number
}
export function noise({ t, d = 0.05, g = 0.1, type = 'bandpass', f = 2000, q = 1, out, to }: NoiseOpts) {
  if (!rig) return
  const { ctx, sfxOut, noiseBuf } = rig
  const t0 = t ?? ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = noiseBuf
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(f, t0)
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t0 + d)
  filter.Q.value = q
  const level = ctx.createGain()
  level.gain.setValueAtTime(g, t0)
  level.gain.exponentialRampToValueAtTime(SILENT, t0 + d)
  source.connect(filter)
  filter.connect(level)
  level.connect(out ?? sfxOut)
  source.start(t0, Math.random())
  source.stop(t0 + d + 0.02)
}

// moves the generated music's volume to a new level over some seconds, from wherever it is now
export function rampMusicTo(level: number, seconds: number) {
  if (!rig) return
  const { ctx, musicOut } = rig
  const t0 = ctx.currentTime
  musicOut.gain.cancelScheduledValues(t0)
  musicOut.gain.setValueAtTime(musicOut.gain.value, t0)
  musicOut.gain.linearRampToValueAtTime(level, t0 + seconds)
}
