import { expect, it } from 'vitest'
import { Run } from '../src/game/run'
import { extension, powerAt, feverDuration } from '../src/game/boosts'
import { career, record, badges } from '../src/game/career'
import { weekStart } from '../src/game/week'
import { pilot } from '../src/game/replay'

it('triggers Fever once per ten orbs and tracks career progress', () => {
  const run = new Run()
  run.mask = () => 256
  while (run.orbs < 10 && run.ticks < 1000) run.step()
  expect(run.fever).toBe(feverDuration)
  expect(run.bonusXP).toBeGreaterThanOrEqual(28)
  expect(run.powerUps).toBe(2)
  for (let i = 0; i < feverDuration; i++) run.step()
  expect(run.fever).toBe(0)
  const stats = career('invalid')
  record(stats, run)
  expect(badges(stats).find(([name]) => name === 'Ignition')?.[2]).toBe(true)
  expect(career(JSON.stringify(stats))).toEqual(stats)
})
it('expires Phase and leaves shield charge intact', () => {
  const run = new Run()
  run.mask = () => 1
  run.charge = 3
  run.power = 3
  run.remaining = 150
  for (let i = 0; i < 150; i++) run.step()
  expect(run.dead).toBe(false)
  expect(run.power).toBe(0)
  expect(Math.abs(run.shattered)).toBe(0)
  expect(run.charge).toBe(3)
  for (let i = 0; i < 65; i++) run.step()
  expect(run.dead).toBe(true)
})
it('keeps moving walls passable and excludes slow motion from Sprint', () => {
  expect(powerAt(18, false)).toBe(4)
  expect(powerAt(18, true)).not.toBe(4)
  expect(extension(2, 1)).not.toBe(extension(2, 20))
  const run = new Run('daily')
  for (let i = 0; i < 6000; i++) pilot(run)
  expect(run.dead).toBe(false)
  expect(run.fevers).toBeGreaterThan(0)
})
it('resets on Monday UTC across a year boundary', () => {
  expect(weekStart('2027-01-03')).toBe('2026-12-28')
  expect(weekStart('2027-01-04')).toBe('2027-01-04')
})
