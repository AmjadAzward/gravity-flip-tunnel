import { read, save } from '../utils/storage'

let ctx: AudioContext | undefined, bus: GainNode | undefined, noise: AudioBuffer | undefined
export let muted = read('mute') === 'true'
export let musicVolume = Math.min(100, Math.max(0, Number(read('music', '65')) || 0))
let next = 0,
  step = 0,
  active = false

export function unlock() {
  if (!window.AudioContext || muted) return
  if (!ctx) {
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.gain.value = 0
    bus.connect(ctx.destination)
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.15), ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
}
export function mute() {
  muted = !muted
  save('mute', String(muted))
  if (muted) {
    stopMusic()
    void ctx?.suspend()
  } else unlock()
}
export function volume(value: number) {
  musicVolume = Math.min(100, Math.max(0, value))
  save('music', String(musicVolume))
  if (active && ctx && bus) bus.gain.setTargetAtTime(musicVolume / 100, ctx.currentTime, 0.015)
  if (!musicVolume) stopMusic()
}
export function stopMusic() {
  if (ctx && bus) bus.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
  active = false
  next = 0
}
function voice(
  context: AudioContext,
  out: AudioNode,
  at: number,
  hz: number,
  end: number,
  length: number,
  level: number,
  type: OscillatorType,
) {
  const osc = context.createOscillator(),
    gain = context.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(hz, at).exponentialRampToValueAtTime(end, at + length)
  gain.gain
    .setValueAtTime(0, at)
    .linearRampToValueAtTime(level, at + 0.006)
    .exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + length)
}
export function tone(hz: number, end: number, length = 0.13, level = 0.07) {
  if (ctx && !muted)
    voice(ctx, ctx.destination, ctx.currentTime, hz, end, length, level, 'triangle')
}
export function levelUp() {
  if (!ctx || muted) return
  const t = ctx.currentTime + 0.16
  for (const [i, hz] of [523.25, 659.25, 784, 1046.5].entries())
    voice(ctx, ctx.destination, t + i * 0.085, hz, hz, 0.32, 0.085, 'triangle')
}
function drum(context: AudioContext, out: AudioNode, t: number, snare: boolean) {
  const source = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    gain = context.createGain()
  source.buffer = noise!
  filter.type = 'highpass'
  filter.frequency.value = snare ? 1500 : 7500
  const duration = snare ? 0.14 : 0.045
  gain.gain
    .setValueAtTime(snare ? 0.09 : 0.045, t)
    .exponentialRampToValueAtTime(0.0001, t + duration)
  source.connect(filter).connect(gain).connect(out)
  source.start(t)
  source.stop(t + duration)
}
// Eight bars in A minor. Each pair of bars answers the lead with a different ending.
const bass = [45, 41, 48, 43, 45, 41, 38, 40]
const hook = [
  [76, 0, 0, 72, 0, 74, 76, 0, 81, 0, 79, 0, 76, 0, 0, 0],
  [72, 0, 0, 69, 0, 72, 0, 0, 76, 0, 0, 74, 0, 72, 0, 0],
  [79, 0, 0, 76, 0, 79, 81, 0, 84, 0, 83, 0, 79, 0, 0, 0],
  [74, 0, 0, 71, 0, 74, 0, 0, 79, 0, 0, 76, 0, 74, 0, 0],
  [76, 0, 0, 72, 0, 74, 76, 0, 81, 0, 84, 0, 83, 0, 81, 0],
  [77, 0, 0, 76, 0, 72, 0, 0, 69, 0, 0, 72, 0, 76, 0, 0],
  [77, 0, 0, 74, 0, 69, 72, 0, 74, 0, 76, 0, 77, 0, 0, 0],
  [76, 0, 0, 71, 0, 68, 0, 0, 71, 0, 74, 0, 76, 0, 0, 0],
]
const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
function beat(context: AudioContext, out: AudioNode, t: number, combo: number, fever: boolean) {
  const bar = step >> 4,
    i = step % 16,
    root = bass[bar],
    lead = hook[bar][i]
  if (i % 4 === 0) voice(context, out, t, 155, 39, 0.19, 0.32, 'sine')
  if (i % 8 === 4) drum(context, out, t, true)
  if (i % 4 === 2 || (combo >= 4 && i % 8 === 7)) drum(context, out, t, false)
  if (i === 0 || i === 3 || i === 6 || i === 8 || i === 11 || i === 14) {
    const f = pitch(root + (i === 6 || i === 14 ? 12 : 0))
    voice(context, out, t + 0.015, f, f, 0.27, 0.2, 'triangle')
  }
  if (lead) {
    const f = pitch(lead)
    voice(context, out, t, f, f, 0.36, 0.095, 'triangle')
    if (combo >= 3) voice(context, out, t + 0.17, f / 2, f / 2, 0.22, 0.04, 'sine')
  }
  if (combo === 5 && i % 4 === 1) {
    const f = pitch(root + 24 + (i === 5 || i === 13 ? 7 : 0))
    voice(context, out, t, f, f, 0.18, 0.055, 'triangle')
  }
  if (fever && i % 2 === 0) {
    const f = pitch(root + 36 + (i % 8 === 2 ? 7 : i % 8 === 4 ? 12 : 0))
    voice(context, out, t + 0.035, f, f, 0.135, 0.075, 'sine')
  }
  step = (step + 1) % 128
}
export function music(tick: number, combo: number, fever: boolean) {
  if (!ctx || !bus || muted || !musicVolume || ctx.state !== 'running') return
  if (!active || tick === 1) {
    if (tick === 1) step = 0
    active = true
    bus.gain.setTargetAtTime(musicVolume / 100, ctx.currentTime, 0.015)
  }
  // Use the audio clock so variable frame times don't bunch notes together.
  const now = ctx.currentTime
  if (next < now) next = now + 0.01
  while (next < now + 0.12) {
    beat(ctx, bus, next, combo, fever)
    next += 60 / 128 / 4
  }
}
