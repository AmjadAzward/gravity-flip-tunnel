import type { Run } from './run'
import { numberOfDay } from './rng'

export type Skin = { name: string; color: string; xp: number; mark?: string }
// Thresholds are cumulative. Save files keep the original six indices.
export const threshold = (level: number) => 50 * (level - 1) ** 2
export const playerLevel = (xp: number) => 1 + Math.floor(Math.sqrt(xp / 50))
export const skins: Skin[] = [
  { name: 'Ice', color: '#00edff', xp: 0 },
  { name: 'Rose', color: '#ff60cb', xp: 100 },
  { name: 'Solar', color: '#ff962f', xp: 300 },
  { name: 'Violet', color: '#a582ff', xp: 650 },
  { name: 'Lime', color: '#a8ff42', xp: 1100 },
  { name: 'Ember', color: '#ff4848', xp: 1800 },
  {
    name: 'Bolt',
    color: '#ffe04b',
    xp: threshold(2),
    mark: '57,7 22,56 46,56 39,94 81,40 56,40 69,7',
  },
  {
    name: 'Nova',
    color: '#ff85df',
    xp: threshold(3),
    mark: '50,6 62,35 94,38 69,58 77,89 50,71 23,89 31,58 6,38 38,35',
  },
  { name: 'Prism', color: '#46ffca', xp: threshold(4), mark: '50,5 84,48 50,95 16,48' },
  {
    name: 'Heart',
    color: '#ff5279',
    xp: threshold(5),
    mark: '50,87 12,49 12,31 24,18 39,18 50,30 61,18 76,18 88,31 88,49',
  },
  {
    name: 'Crown',
    color: '#ffb64d',
    xp: threshold(6),
    mark: '19,76 10,29 34,45 50,12 66,45 90,29 81,76',
  },
  {
    name: 'Eclipse',
    color: '#bd9aff',
    xp: threshold(8),
    mark: '61,10 40,12 21,26 13,47 17,67 32,83 54,89 72,84 88,68 70,70 53,62 45,47 45,30',
  },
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
export function finish(p: Profile, run: Summary & { bonusXP?: number }) {
  const before = p.xp
  let completed = 0
  if (p.day === run.date)
    missions(p.day).forEach((m, i) => {
      const previous = p.counts[i]
      p.counts[i] = Math.min(m.goal, previous + m.value(run))
      if (previous < m.goal && p.counts[i] === m.goal) completed++
    })
  const gained =
    5 + Math.floor(run.ticks / 60) + run.orbs * 3 + completed * bonus + (run.bonusXP ?? 0)
  p.xp += gained
  const unlocked = skins.filter((s) => s.xp > before && s.xp <= p.xp)
  return { gained, completed, unlocked, promoted: playerLevel(p.xp) > playerLevel(before) }
}
