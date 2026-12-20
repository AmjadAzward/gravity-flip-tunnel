import { test, expect } from 'vitest'
import { chunks, safe } from '../src/game/chunks'
import { random } from '../src/game/rng'
import { cap, flipTicks, gap, Run } from '../src/game/run'
import { pilot, Replay } from '../src/game/replay'
import { plausible, validate } from '../server/validation'
test('identical daily seeds make identical sequences', () => {
  const seq = (date: string) => Array.from({ length: 50 }, random(date))
  expect(seq('2026-12-20')).toEqual(seq('2026-12-20'))
  expect(seq('2026-12-21')).not.toEqual(seq('2026-12-20'))
  const a = new Run('daily'),
    b = new Run('daily')
  for (let i = 0; i < 120; i++) expect(a.mask(i)).toBe(b.mask(i))
})
test('each gate leaves a reachable lane even at maximum speed', () => {
  expect(safe(257)).toBe(false)
  expect(safe(0)).toBe(false)
  expect(chunks.flat().every(safe)).toBe(true)
  expect((gap - 2.3) / cap).toBeGreaterThan(flipTicks / 60)
  const run = new Run('daily')
  for (let i = 0; i < 150000; i++) {
    pilot(run)
    if (run.dead) throw Error('Crash at ' + i)
    if (i % 100 === 0 && i >= 200)
      expect(plausible(run.score, Math.ceil((run.ticks * 1000) / 60), run.best)).toBe(true)
  }
  expect(run.speed).toBe(cap)
})
test('replay restores impact position', () => {
  const run = new Run(),
    replay = new Replay()
  while (!run.dead && run.ticks < 3000) {
    run.step()
    replay.record(run)
  }
  expect(run.dead).toBe(true)
  const distance = run.distance
  for (let i = 0; i < 240; i++) replay.advance(run)
  expect(run.distance).toBe(distance)
})
test('submission checks score, mode, nickname and UTC day', () => {
  const row = {
    name: ' Pilot! ',
    mode: 'endless',
    dailyDate: null,
    score: 165,
    survivalMs: 5000,
    maxCombo: 2,
  }
  expect(validate(row)?.player_name).toBe('Pilot')
  for (const invalid of [
    { score: 9999 },
    { score: -1 },
    { score: 1.2 },
    { mode: 'daily' },
    { maxCombo: 6 },
    { survivalMs: 0 },
    { name: 'shit' },
    { name: 'x'.repeat(17) },
  ])
    expect(validate({ ...row, ...invalid })).toBeUndefined()
})
test('a shield protects exactly one gate, including all collision ticks', () => {
  const run = new Run('daily')
  run.mask = () => 1
  run.charge = 5
  const replay = new Replay()
  while (!run.dead && run.ticks < 300) {
    run.step()
    replay.record(run)
  }
  expect(run.dead).toBe(true)
  expect(run.saves).toBe(1)
  expect(run.charge).toBe(0)
  expect(run.distance).toBeGreaterThan(61)
  replay.advance(run)
  expect(run.shield).toBe(true)
  while (!replay.advance(run)) {}
  expect(run.shield).toBe(false)
})
test('five orbs charge a shield and further pickups cannot stack it', () => {
  const run = new Run()
  run.mask = () => 256
  while (run.orbs < 6 && run.ticks < 600) run.step()
  expect(run.orbs).toBe(6)
  expect(run.charge).toBe(5)
})
