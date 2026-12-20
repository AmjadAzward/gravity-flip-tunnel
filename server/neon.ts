import { neon } from '@neondatabase/serverless'
import type { validate } from './validation.js'
type Score = NonNullable<ReturnType<typeof validate>>

export async function insertScore(
  url: string,
  row: Score,
  hash: string | null = null,
  code?: string,
) {
  const sql = neon(url)
  // Rank and insert share one snapshot. Tied scores have the same rank.
  const [entry] = await sql`
 with added as (
 insert into scores(player_name,score,survival_ms,max_combo,mode,daily_date,pilot_id)
 values (${row.player_name},${row.score},${row.survival_ms},${row.max_combo},${row.mode},${row.daily_date},(select s.pilot from pilot_sessions s join pilots p on p.id=s.pilot where s.token=${hash} and s.expires>now() and p.code=${code ?? null}))
 returning id,score,mode,daily_date
 )
 select id,(select count(*)::int+1 from scores s where s.mode=added.mode
 and s.daily_date is not distinct from added.daily_date and s.score>added.score) as rank
 from added`
  return { id: entry.id, rank: entry.rank }
}
export async function topScores(
  url: string,
  mode: string,
  date: string | null,
  score: string | null,
) {
  const sql = neon(url)
  const scope = !date
    ? sql`true`
    : mode === 'daily'
      ? sql`daily_date=${date}::date`
      : sql`created_at>=${date + 'T00:00:00Z'}::timestamptz`
  const rows = sql`select id,pilot_id is not null as linked,player_name as name,score,survival_ms as "survivalMs"
 from scores where mode=${mode} and ${scope}
 order by score desc,created_at,id limit 50`
  if (score === null) return { rows: await rows }
  const [leaders, [position]] = await sql.transaction([
    rows,
    sql`
 select count(*)::int+1 as rank from scores where mode=${mode} and ${scope} and score>${Number(score)}`,
  ])
  return { rows: leaders, rank: position.rank }
}
