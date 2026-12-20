export const query = new URLSearchParams(location.search)
const debug =
  query.get('debug') === '1' ? document.body.appendChild(document.createElement('output')) : null
if (debug)
  debug.style.cssText = 'position:fixed;bottom:0;left:0;z-index:10;background:black;color:white'
export let tier = 3
let setting = 'Auto',
  frames = 0,
  start = 0,
  good = 0
export function pixelRatio(width: number, height: number, dpr: number) {
  const budget = tier === 3 ? 2000000 : tier === 2 ? 1200000 : tier === 1 ? 850000 : 560000
  const max = setting === 'High' ? 2 : Math.sqrt(budget / (width * height))
  return Math.min(dpr, tier === 3 ? 2 : 1, Math.max(0.65, max))
}
export function resetSample() {
  frames = 0
  start = 0
  good = 0
}
export function quality(value: string) {
  setting = value
  tier = value === 'Low' ? 0 : value === 'Medium' ? 1 : 3
  resetSample()
  dispatchEvent(new Event('resize'))
}
export function sample(now: number) {
  if (!start) start = now
  frames++
  if (now - start < 1500) return
  const fps = (frames * 1000) / (now - start)
  frames = 0
  start = now
  if (debug) debug.value = Math.round(fps) + ' FPS · Q' + tier
  if (setting !== 'Auto') return
  good = fps > 56 ? good + 1 : 0
  const before = tier
  if (fps < 45 && tier > 0) tier--
  if (good >= 5 && tier < 3) {
    tier++
    good = 0
  }
  if (before !== tier) dispatchEvent(new Event('resize'))
}
