import type { Run } from './run'
import { numberOfDay } from './rng'

export const skins = [
  { name: 'Ice', color: '#00edff', xp: 0 },
  { name: 'Rose', color: '#ff60cb', xp: 100 },
  { name: 'Solar', color: '#ff962f', xp: 300 },
  { name: 'Violet', color: '#a582ff', xp: 650 },
  { name: 'Lime', color: '#a8ff42', xp: 1100 },
  { name: 'Ember', color: '#ff4848', xp: 1800 },
]
export type Profile = { xp: number; skin: number; day: string; counts: number[] }
type Summary = Pick<Run, 'ticks' | 'orbs' | 'score' | 'best' | 'date'>
export function missions(date: string) {
  const day = numberOfDay(date)
  const orbs = 4 + (day % 3),
    seconds = 15 + ((day + 1) % 3) * 5,
    score = 500 + (day % 4) * 150
  return [
    { title: 'Collect ' + orbs + ' orbs', goal: orbs, value: (r: Summary) => r.orbs },
    day % 2
      ? {
          title: 'Survive ' + seconds + 's total',
          goal: seconds * 60,
          timed: true,
          value: (r: Summary) => r.ticks,
        }
      : { title: 'Earn ' + score + ' points total', goal: score, value: (r: Summary) => r.score },
    day % 3
      ? { title: 'Reach ×5 in two runs', goal: 2, value: (r: Summary) => Number(r.best === 5) }
      : { title: 'Score 600 in one run', goal: 1, value: (r: Summary) => Number(r.score >= 600) },
  ]
}
export function profile(raw: string, day: string): Profile {
  const blank = { xp: 0, skin: 0, day, counts: [0, 0, 0] }
  try {
    const p: Profile = JSON.parse(raw)
    if (!Number.isSafeInteger(p.xp) || p.xp < 0) return blank
    blank.xp = p.xp
    if (Number.isInteger(p.skin) && skins[p.skin]?.xp <= p.xp) blank.skin = p.skin
    if (
      day === p.day &&
      Array.isArray(p.counts) &&
      p.counts.length === 3 &&
      p.counts.every((n) => Number.isSafeInteger(n) && n >= 0)
    )
      blank.counts = p.counts
  } catch {
    /* First play or damaged storage. */
  }
  return blank
}
export const bonus = 40
export function finish(p: Profile, run: Summary) {
  const before = p.xp
  let completed = 0
  if (p.day === run.date)
    missions(p.day).forEach((m, i) => {
      const previous = p.counts[i]
      p.counts[i] = Math.min(m.goal, previous + m.value(run))
      if (previous < m.goal && p.counts[i] === m.goal) completed++
    })
  const gained = 5 + Math.floor(run.ticks / 60) + run.orbs * 3 + completed * bonus
  p.xp += gained
  const unlocked = skins.filter((s) => s.xp > before && s.xp <= p.xp)
  return { gained, completed, unlocked }
}
