import { expect, it } from 'vitest'
import { clean, merge } from '../src/game/cloud'
import { token } from '../server/session'
import type { Request } from '../server/db'

const day = '2026-12-20'
it('combines separate device gains while preserving the higher records and winning ghost', () => {
  const base = clean({ progress: { xp: 20 }, career: { runs: 2 }, name: 'Old' })
  const remote = clean({
    progress: { xp: 70 },
    career: { runs: 3, longest: 30 },
    name: 'New',
    endless: 888,
    sprint: 1350,
    ghost: 'A'.repeat(1801),
  })
  const local = clean({
    progress: { xp: 30 },
    career: { runs: 3, longest: 15 },
    name: 'Old',
    endless: 111,
    sprint: 100,
  })
  const result = merge(remote, local, base, day)
  expect(result).toMatchObject({
    progress: { xp: 80 },
    career: { runs: 4, longest: 30 },
    name: 'New',
    endless: 888,
    sprint: 1350,
    ghost: remote.ghost,
  })
  expect(merge(result, result, result, day)).toEqual(result)
})
it('starts a new daily cycle without resetting XP', () => {
  const old = clean({
    date: '2026-12-19',
    daily: 77,
    progress: { xp: 55, day: '2026-12-19', counts: [1, 2, 3] },
  })
  expect(merge(old, old, old, day)).toMatchObject({
    daily: 0,
    progress: { day, xp: 55, counts: [0, 0, 0] },
  })
})
it('limits imported fields and rejects invalid numbers', () => {
  const result = clean({
    identity_key: 'other',
    progress: { xp: -20 },
    ghost: 'invalid',
    name: '<abc>',
    career: { points: Infinity },
  })
  expect(result).not.toHaveProperty('identity_key')
  expect(result).toMatchObject({
    name: 'abc',
    progress: { xp: 0 },
    career: { points: 0 },
    ghost: '',
  })
})
it('requires a full session cookie and never stores the raw token', () => {
  const read = (cookie: string) => token({ headers: { cookie } } as Request)
  const secret = 'f'.repeat(64)
  expect(read('other_gft_session=' + secret)).toBeNull()
  expect(read('gft_session=invalid')).toBeNull()
  const key = read('a=1; gft_session=' + secret)
  expect(key).toHaveLength(64)
  expect(key).not.toBe(secret)
})
