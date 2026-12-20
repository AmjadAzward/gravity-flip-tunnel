export const sprintTicks = 30 * 60
export const course = 'sprint-v1'
export const penalty = 100
export const medals = [
  { name: 'Bronze', score: 1000 },
  { name: 'Silver', score: 2500 },
  { name: 'Gold', score: 4000 },
]
export function medal(score: number) {
  const next = medals.findIndex((m) => m.score > score)
  return next === -1 ? 'Gold' : next === 0 ? 'Finisher' : medals[next - 1].name
}
export function challengeTarget(raw: string | null) {
  return raw && /^\d{1,4}$/.test(raw) && Number(raw) <= 5000 ? Number(raw) : null
}
// Fixed-step positions have 21 possible heights. One character per tick keeps a ghost under 2 KB.
export class Sprint {
  private frames = new Uint8Array(sprintTicks + 1)
  readonly ghost: string
  hits = 0
  lost = 0
  constructor(saved = '') {
    this.ghost = /^[A-U]{1801}$/.test(saved) ? saved : ''
  }
  record(tick: number, y: number) {
    this.frames[tick] = Math.round((y + 4.5) / 0.45)
  }
  encode() {
    return Array.from(this.frames, (n) => String.fromCharCode(n + 65)).join('')
  }
  height(tick: number) {
    return (this.ghost.charCodeAt(tick) - 65) * 0.45 - 4.5
  }
}
