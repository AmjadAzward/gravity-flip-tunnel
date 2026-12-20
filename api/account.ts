import { send, type Request, type Response } from '../server/db.js'
import { session, db, token } from '../server/session.js'
import { authenticate, begin } from '../server/auth.js'
import { clean } from '../src/game/cloud.js'
const attempts = new Map<string, number>()
let reset = 0
function limited(req: Request) {
  if (Date.now() > reset) {
    attempts.clear()
    reset = Date.now() + 60000
  }
  const ip = String(req.headers['x-vercel-forwarded-for'] ?? req.socket.remoteAddress)
  const n = 1 + (attempts.get(ip) ?? 0)
  attempts.set(ip, n)
  return n > 30
}
export default async function account(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'private, no-store')
  const origin = process.env.VERCEL
    ? new URL(process.env.VITE_SITE_URL!).origin
    : 'http://' + req.headers.host
  if (
    req.method !== 'POST' ||
    req.headers.origin !== origin ||
    !req.headers['content-type']?.startsWith('application/json')
  )
    return send(res, 403, {})
  const body = req.body as Record<string, unknown>
  if (!body || JSON.stringify(body).length > 24000) return send(res, 400, {})
  const { action, kind } = body
  try {
    const sql = db()
    const hash = token(req)
    if (action === 'logout') {
      if (hash) await sql`delete from pilot_sessions where token=${hash}`
      await session(res)
      return send(res, 200, {})
    }
    if (action === 'begin' && (kind === 'login' || kind === 'register')) {
      if (limited(req)) return send(res, 429, {})
      return send(res, 200, await begin(kind, new URL(origin).hostname))
    }
    if (action === 'auth') {
      if (limited(req)) return send(res, 429, {})
      const id = await authenticate(body, origin).catch(() => null)
      if (!id) return send(res, 401, {})
      await session(res, id)
      return send(res, 200, {})
    }
    if (!hash) return send(res, 401, {})
    const [pilot] =
      await sql`select p.id,p.code,p.data,p.revision,p.claimed=(now() at time zone 'UTC')::date as claimed from pilots p join pilot_sessions s on p.id=s.pilot where s.token=${hash} and s.expires>now()`
    if (!pilot || (body.code && pilot.code !== body.code)) return send(res, 401, {})
    const { id, code } = pilot
    const receipts: string[] = pilot.data.receipts ?? []
    if (action === 'record') {
      const mode = body.mode === 'daily' ? 'daily' : 'endless'
      const scope =
        mode === 'daily'
          ? sql`daily_date=(now() at time zone 'UTC')::date`
          : body.week
            ? sql`created_at>=date_trunc('week',now(),'UTC')`
            : sql`true`
      const [best] =
        await sql`select id,score from scores where pilot_id=${id} and mode=${mode} and ${scope} order by score desc,created_at limit 1`
      return send(res, 200, best ?? {})
    }

    if (action === 'save' || action === 'claim') {
      if (body.revision !== pilot.revision) return send(res, 409, {})
      const data = clean(action === 'save' ? body.data : pilot.data)
      const claim = action === 'claim'
      if (claim) data.progress.xp += 20
      if (typeof body.operation === 'string' && /^[a-f0-9-]{36}$/.test(body.operation))
        receipts.push(body.operation)
      const stored = { ...data, receipts: receipts.slice(-64) }

      const [row] =
        await sql`update pilots set data=${JSON.stringify(stored)}::jsonb,revision=revision+1,claimed=case when ${claim} then (now() at time zone 'UTC')::date else claimed end where id=${id} and revision=${pilot.revision} and (not ${claim} or claimed is distinct from (now() at time zone 'UTC')::date) returning revision`
      if (!row) return send(res, 409, {})
      return send(res, 200, {
        code,
        data,
        revision: row.revision,
        claimed: claim || !!pilot.claimed,
      })
    }
    if (action === 'add' || action === 'remove') {
      if (limited(req)) return send(res, 429, {})
      if (
        typeof body.rival !== 'string' ||
        !/^([A-F0-9]{12})$/.test(body.rival) ||
        body.rival === code
      )
        return send(res, 400, {})
      const [other] = await sql`select id from pilots where code=${body.rival}`
      if (!other) return send(res, 404, {})
      if (action === 'add')
        await sql`insert into rivals select ${id}::uuid,${other.id}::uuid where (select count(*) from rivals where owner_id=${id})<30 on conflict do nothing`
      else await sql`delete from rivals where owner_id=${id} and rival_id=${other.id}`
    }
    const rivals =
      action === 'sync'
        ? []
        : await sql`select p.code,p.data->>'name' as name,p.data->'progress'->'xp' as xp,p.data->'sprint' as sprint,p.data->'avatar' as avatar,(select max(score) from scores where pilot_id=p.id and mode='endless') as best from rivals r join pilots p on r.rival_id=p.id where r.owner_id=${id} order by best desc nulls last`
    return send(res, 200, {
      code,
      data: clean(pilot.data),
      revision: pilot.revision,
      claimed: !!pilot.claimed,
      receipts,
      rivals,
    })
  } catch {
    return send(res, 503, {})
  }
}
