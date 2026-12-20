import { createHash, randomBytes } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import type { Request, Response } from './db.js'
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
export const db = () => neon(process.env.DATABASE_URL!)
export function token(req: Request) {
  const value = req.headers.cookie?.match(/(?:^|;\s*)gft_session=([a-f0-9]{64})(?:;|$)/)?.[1]
  return value ? hash(value) : null
}
export async function session(res: Response, id?: string) {
  const value = id ? randomBytes(32).toString('hex') : ''
  if (id) await db()`insert into pilot_sessions(token,pilot) values(${hash(value)},${id})`
  res.setHeader(
    'Set-Cookie',
    `gft_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${id ? 2592000 : 0}${process.env.VERCEL ? '; Secure' : ''}`,
  )
}
