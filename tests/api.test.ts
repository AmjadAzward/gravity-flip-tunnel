import { expect, test, vi } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import submit from '../api/submit-score'
import board from '../api/leaderboard'
import type { Request } from '../server/db'
function request(method: string, url: string, body?: unknown) {
  const req = new IncomingMessage(new Socket()) as Request
  req.method = method
  req.url = url
  req.body = body
  return req
}
test('reject invalid data and methods without calling Supabase', async () => {
  const req = request('POST', '/api/submit-score', {})
  const res = new ServerResponse(req)
  await submit(req, res)
  expect(res.statusCode).toEqual(400)
  const other = new ServerResponse(req)
  await board(req, other)
  expect(other.statusCode).toEqual(405)
})
test('top scores and tied rank use the selected day', async () => {
  vi.stubEnv('DATABASE_URL', '')
  vi.stubEnv('SUPABASE_URL', 'https://example.test')
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test')
  const fetch = vi.fn(async (_url: unknown, init?: RequestInit) =>
    init?.method === 'HEAD'
      ? new Response(null, { headers: { 'Content-Range': '0-1/2' } })
      : Response.json([]),
  )
  vi.stubGlobal('fetch', fetch)
  try {
    const req = request('GET', '/api/leaderboard?mode=daily&scope=today&score=123')
    const res = new ServerResponse(req)
    const end = vi.spyOn(res, 'end')
    await board(req, res)
    expect(end).toHaveBeenCalledWith(JSON.stringify({ rows: [], rank: 3 }))
    expect(String(fetch.mock.calls[0][0])).toContain('limit=50')
    expect(String(fetch.mock.calls[1][0])).toContain('score=gt.123')
    expect(String(fetch.mock.calls[1][0])).toContain('daily_date=eq.')
  } finally {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  }
})
