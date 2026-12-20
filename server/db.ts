import { createClient } from '@supabase/supabase-js'
import type { IncomingMessage, ServerResponse } from 'node:http'
export type Request = IncomingMessage & { body: unknown }
export type Response = ServerResponse
export function send(res: Response, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}
export function database() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
export async function rank(
  db: ReturnType<typeof database>,
  mode: string,
  date: string | null,
  score: number,
) {
  let query = db
    .from('scores')
    .select('id', { head: true, count: 'exact' })
    .eq('mode', mode)
    .gt('score', score)
  if (date)
    query =
      mode === 'daily' ? query.eq('daily_date', date) : query.gte('created_at', date + 'T00:00:00Z')
  const { count, error } = await query
  if (error || count === null) throw error
  return count + 1
}
