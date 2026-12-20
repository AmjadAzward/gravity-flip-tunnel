import { read, save } from '../utils/storage'
let ctx: AudioContext | undefined
export let muted = read('mute') === 'true'
export function unlock() {
  if (!window.AudioContext || muted) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}
export function mute() {
  muted = !muted
  save('mute', String(muted))
  if (muted) void ctx?.suspend()
  else unlock()
}
export function tone(hz: number, end: number, length = 0.13, volume = 0.07) {
  if (!ctx || muted) return
  const oscillator = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime
  oscillator.type = 'triangle'
  oscillator.frequency.setValueAtTime(hz, t).exponentialRampToValueAtTime(end, t + length)
  gain.gain.setValueAtTime(volume, t).exponentialRampToValueAtTime(0.0001, t + length)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start()
  oscillator.stop(t + length)
}
const notes = [55, 220, 330, 440, 65, 262, 392, 523, 49, 196, 294, 392, 41, 165, 247, 330]
export function music(tick: number) {
  if (tick % 10) return
  const hz = notes[(tick / 10) % 16]
  tone(hz, hz, 0.28, hz < 100 ? 0.06 : 0.022)
}
