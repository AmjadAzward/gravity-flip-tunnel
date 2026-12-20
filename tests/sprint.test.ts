import { expect, test } from 'vitest'
import { Run } from '../src/game/run'
import { pilot } from '../src/game/replay'
import { medal, challengeTarget, sprintTicks } from '../src/game/sprint'

test('sprint lasts exactly 30 seconds and records a reproducible best path', () => {
  const first = new Run('sprint')
  const path = [first.y]
  for (let t = 0; t < sprintTicks; t++) {
    pilot(first)
    path.push(first.y)
  }
  expect(first.finished).toBe(true)
  expect(first.dead).toBe(false)
  expect(medal(first.score)).toBe('Gold')
  first.step()
  expect(first.ticks).toBe(1800)
  const retry = new Run('sprint', first.sprint!.encode())
  for (let i = 0; i < 36; i++) expect(first.mask(i)).toBe(retry.mask(i))
  path.forEach((value, i) => expect(retry.sprint!.height(i)).toBeCloseTo(value))
})
test('an unshielded hit costs points once per gate while the clock continues', () => {
  const run = new Run('sprint')
  run.mask = () => 1
  while (run.ticks < 160) run.step()
  expect(run.dead).toBe(false)
  expect(run.sprint!.hits).toBe(1)
  expect(run.score).toBeLessThan(15)
  run.charge = 5
  while (run.ticks < 220) run.step()
  expect(run.saves).toBe(1)
  expect(run.sprint!.hits).toBe(1)
})
test('sprint challenges accept score targets and ignore malformed data', () => {
  expect(challengeTarget('3050')).toBe(3050)
  for (const raw of [null, '', '-1', '1.1', '9999', 'oops']) expect(challengeTarget(raw)).toBeNull()
  expect(new Run('sprint', 'invalid').sprint?.ghost).toBe('')
  expect(new Run('daily').sprint).toBeUndefined()
  expect(new Run().sprint).toBeUndefined()
})
