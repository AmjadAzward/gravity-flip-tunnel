export const boosts = ['', 'Magnet', 'Double XP', 'Phase', 'Slow motion'] as const
export const boostColors = [0xffd943, 0x52edff, 0xff88ed, 0x66ffac, 0xb492ff]
export const feverDuration = 360
export function powerAt(index: number, sprint: boolean) {
  if (index % 5 !== 3) return 0
  // Keep the Sprint clock and distance identical for all ghost races.
  return 1 + (Math.floor(index / 5) % (sprint ? 3 : 4))
}
// Only the occupied lane extends inward. The opposite wall is always clear.
export function extension(index: number, ticks: number) {
  return index % 4 === 2 ? 0.65 * (1 + Math.sin(ticks * 0.07 + index)) : 0
}
