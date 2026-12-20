export type RankedMode = 'daily' | 'endless'
export type Mode = RankedMode | 'sprint'
export const launch = '2026-12-20'
export const today = () => new Date().toISOString().slice(0, 10)
export const numberOfDay = (date: string) => 1 + (Date.parse(date) - Date.parse(launch)) / 86400000
export function random(seed: string) {
  let state = 0
  for (const c of seed) state = (Math.imul(state, 31) + c.charCodeAt(0)) | 0
  return () => {
    let x = (state = (state + 0x6d2b79f5) | 0)
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
