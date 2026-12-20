import { token } from '../server/session.js'
import { insertScore } from '../server/neon.js'
import { database, send, rank, type Request, type Response } from '../server/db.js'
import { validate } from '../server/validation.js'
const clients = new Map<string, { until: number; count: number }>()
function limited(req: Request) {
  const ip = String(req.headers['x-vercel-forwarded-for'] ?? req.socket.remoteAddress)
  const now = Date.now()
  let entry = clients.get(ip)
  if (!entry || now >= entry.until) {
    for (const [key, value] of clients) if (value.until <= now) clients.delete(key)
    clients.set(ip, (entry = { until: now + 60000, count: 0 }))
  }
  return ++entry.count > 10
}
export default async function submit(req: Request, res: Response) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST required' })
  if (limited(req)) return send(res, 429, { error: 'Try again later' })
  const row = validate(req.body)
  if (!row) return send(res, 400, { error: 'Invalid run or nickname' })
  try {
    if (process.env.DATABASE_URL)
      return send(
        res,
        200,
        await insertScore(
          process.env.DATABASE_URL,
          row,
          token(req),
          (req.body as { pilot?: string }).pilot,
        ),
      )
    const db = database()
    const { data, error } = await db.from('scores').insert(row).select('id').single()
    if (error) throw error
    send(res, 200, { id: data.id, rank: await rank(db, row.mode, row.daily_date, row.score) })
  } catch {
    send(res, 503, { error: 'Offline' })
  }
}
