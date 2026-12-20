import { test, expect } from 'vitest'
import { bonus, finish, profile, missions } from '../src/game/progress'
const day = '2026-12-20'
const run = { date: day, orbs: 3, ticks: 600, score: 400, best: 4 }
test('missions accumulate and pay once across reloads', () => {
  const player = profile('', day)
  expect(finish(player, run).completed).toBe(0)
  const saved = profile(JSON.stringify(player), day)
  expect(finish(saved, run).completed).toBe(1)
  expect(saved.xp).toBe(48 + bonus)
  const result = finish(saved, run)
  expect(result.completed).toBe(1)
  expect(result.unlocked[0].name).toBe('Rose')
  expect(finish(saved, run).completed).toBe(0)
  expect(missions(day)).toHaveLength(3)
})
test('new UTC day resets only goals and cannot credit yesterday twice', () => {
  const player = profile('{"skin":1,"xp":200,"counts":[5,2,1],"day":"2026-12-20"}', '2026-12-21')
  expect(player.counts).toEqual([0, 0, 0])
  expect(player.skin).toBe(1)
  expect(player.xp).toBe(200)
  finish(player, run)
  expect(player.counts).toEqual([0, 0, 0])
})
test('invalid saves and locked colors fall back safely', () => {
  expect(profile('bad', day).xp).toBe(0)
  expect(profile('{"xp":50,"skin":2}', day).skin).toBe(0)
})
