import { weekStart } from '../src/game/week.js'
import { topScores } from '../server/neon.js'
import { database, send, rank, type Request, type Response } from '../server/db.js'
export default async function leaderboard(req: Request, res: Response) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET required' })
  const params = new URL(req.url!, 'https://localhost').searchParams
  const mode = params.get('mode'),
    scope = params.get('scope'),
    score = params.get('score')
  if (
    (mode !== 'daily' && mode !== 'endless') ||
    (scope !== 'today' && scope !== 'alltime' && !(mode === 'endless' && scope === 'week')) ||
    (score !== null && (!/^\d{1,10}$/.test(score) || Number(score) > 2147483647))
  )
    return send(res, 400, { error: 'Invalid query' })
  const today = new Date().toISOString().slice(0, 10)
  const date = scope === 'week' ? weekStart(today) : scope === 'today' ? today : null
  try {
    const cache =
      score === null ? 'public, s-maxage=15, stale-while-revalidate=60' : 'private, no-store'
    if (process.env.DATABASE_URL) {
      const data = await topScores(process.env.DATABASE_URL, mode, date, score)
      res.setHeader('Cache-Control', cache)
      return send(res, 200, data)
    }
    const db = database()
    let query = db
      .from('scores')
      .select('id,name:player_name,score,survivalMs:survival_ms')
      .eq('mode', mode)
    if (date)
      query =
        mode === 'daily'
          ? query.eq('daily_date', date)
          : query.gte('created_at', date + 'T00:00:00Z')
    const { data, error } = await query
      .order('score', { ascending: false })
      .order('created_at')
      .limit(50)
    if (error) throw error
    const position = score === null ? undefined : await rank(db, mode, date, Number(score))
    res.setHeader('Cache-Control', cache)
    send(res, 200, { rows: data, rank: position })
  } catch {
    send(res, 503, { error: 'Offline' })
  }
}
