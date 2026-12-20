export function plausible(score: number, ms: number, combo: number) {
  // At most 36 distance units/s, one pickup per 21 units after 42 units.
  const seconds = ms / 1000
  const distance = Math.min(36 * seconds, 18 * seconds + (seconds * seconds) / 6 + seconds / 360)
  const encounters = Math.max(0, Math.floor((distance + 1) / 21) - 1)
  return (
    Number.isInteger(ms) &&
    ms >= 2000 &&
    ms <= 86400000 &&
    Number.isInteger(combo) &&
    combo >= 1 &&
    combo <= Math.min(5, 1 + encounters) &&
    Number.isInteger(score) &&
    score >= 0 &&
    score <= Math.ceil(distance * combo + 50 * encounters)
  )
}
export function validate(body: unknown) {
  if (!body || typeof body !== 'object') return
  const { name, mode, score, survivalMs, maxCombo, dailyDate } = body as Record<string, unknown>
  if (
    typeof name !== 'string' ||
    name.length > 64 ||
    typeof survivalMs !== 'number' ||
    typeof score !== 'number' ||
    typeof maxCombo !== 'number' ||
    !plausible(score, survivalMs, maxCombo)
  )
    return
  const player_name = name.replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '').trim()
  if (
    !player_name ||
    Array.from(player_name).length > 16 ||
    /fuck|shit|cunt|bitch/i.test(player_name)
  )
    return
  if (mode !== 'daily' && mode !== 'endless') return
  if (dailyDate !== (mode === 'daily' ? new Date().toISOString().slice(0, 10) : null)) return
  return {
    player_name,
    mode,
    score,
    survival_ms: survivalMs,
    max_combo: maxCombo,
    daily_date: typeof dailyDate === 'string' ? dailyDate : null,
  }
}
