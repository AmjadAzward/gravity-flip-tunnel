import type { Run } from './run'
export function career(raw: string) {
  const stats = {
    runs: 0,
    points: 0,
    orbs: 0,
    combo: 0,
    longest: 0,
    fevers: 0,
    saves: 0,
    boosts: 0,
  }
  try {
    const data = JSON.parse(raw)
    for (const key of Object.keys(stats) as (keyof typeof stats)[])
      if (Number.isSafeInteger(data[key]) && data[key] >= 0) stats[key] = data[key]
  } catch {
    /* No valid history on this device. */
  }
  return stats
}
type Stats = ReturnType<typeof career>
export function record(stats: Stats, run: Run) {
  stats.runs++
  stats.points += run.score
  stats.orbs += run.orbs
  stats.combo = Math.max(stats.combo, run.best)
  stats.longest = Math.max(stats.longest, Math.floor(run.ticks / 60))
  stats.fevers += run.fevers
  stats.saves += run.saves
  stats.boosts += run.powerUps
}
export function badges(s: Stats) {
  return [
    ['Launch', 'Finish a run', s.runs >= 1],
    ['Surge', 'Reach ×5 combo', s.combo >= 5],
    ['Rescue', 'Use a shield', s.saves >= 1],
    ['Ignition', 'Trigger Fever', s.fevers >= 1],
    ['Collector', 'Gather 100 orbs', s.orbs >= 100],
    ['Endurance', 'Survive 60s', s.longest >= 60],
  ] as const
}
