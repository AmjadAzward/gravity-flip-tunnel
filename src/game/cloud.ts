// Shared save format. Only game fields may cross the storage boundary.
function count(value: unknown) {
  return typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 2147483647
    ? value
    : 0
}
function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}
const statKeys = ['runs', 'points', 'orbs', 'combo', 'longest', 'fevers', 'saves', 'boosts']
export function clean(value: unknown) {
  const data = object(value),
    stats = object(data.career),
    p = object(data.progress)
  const counts = Array.isArray(p.counts) ? p.counts : []
  return {
    name:
      typeof data.name === 'string'
        ? data.name
            .replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '')
            .trim()
            .slice(0, 16)
        : '',
    progress: {
      xp: count(p.xp),
      skin: count(p.skin),
      day: typeof p.day === 'string' ? p.day.slice(0, 10) : '',
      counts: [0, 1, 2].map((i) => count(counts[i])),
    },
    career: Object.fromEntries(statKeys.map((key) => [key, count(stats[key])])),
    endless: count(data.endless),
    sprint: count(data.sprint),
    daily: count(data.daily),
    date: typeof data.date === 'string' ? data.date.slice(0, 10) : '',
    ghost: typeof data.ghost === 'string' && /^[A-U]{1801}$/.test(data.ghost) ? data.ghost : '',
    trails: count(data.trails) % 4,
    zones: count(data.zones) % 4,
    avatar: count(data.avatar) % 6,
  }
}
export type Snapshot = ReturnType<typeof clean>
// Rebase unsent local gains when another device has already advanced the save.
export function merge(remote: Snapshot, local: Snapshot, base: Snapshot, day: string) {
  const out = clean(remote)
  const gain = (n: number, b: number) => Math.max(0, n - b)
  out.progress.xp += gain(local.progress.xp, base.progress.xp)
  for (const k of statKeys)
    out.career[k] = ['combo', 'longest'].includes(k)
      ? Math.max(remote.career[k], local.career[k])
      : remote.career[k] + gain(local.career[k], base.career[k])
  out.endless = Math.max(remote.endless, local.endless)
  if (local.sprint > remote.sprint) {
    out.sprint = local.sprint
    out.ghost = local.ghost
  }
  out.date = day
  out.daily = Math.max(remote.date === day ? remote.daily : 0, local.date === day ? local.daily : 0)
  out.progress.day = day
  out.progress.counts = [0, 1, 2].map(
    (i) =>
      (remote.progress.day === day ? remote.progress.counts[i] : 0) +
      gain(
        local.progress.day === day ? local.progress.counts[i] : 0,
        base.progress.day === day ? base.progress.counts[i] : 0,
      ),
  )
  if (local.progress.skin !== base.progress.skin) out.progress.skin = local.progress.skin
  for (const k of ['trails', 'zones', 'avatar'] as const)
    if (local[k] !== base[k]) out[k] = local[k]
  if (local.name !== base.name) out.name = local.name
  return clean(out)
}
