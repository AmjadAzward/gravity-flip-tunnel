import account from '../api/account.js'
import type { Plugin } from 'vite'
import type { Request } from './db.js'
import submit from '../api/submit-score.js'
import leaderboard from '../api/leaderboard.js'
export function localApi(env: Record<string, string>): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      for (const name of [
        'CLERK_SECRET_KEY',
        'DATABASE_URL',
        'SUPABASE_URL',
        'SUPABASE_SERVICE_ROLE_KEY',
      ]) {
        if (env[name]) process.env[name] = env[name]
      }
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path !== '/api/account' && path !== '/api/leaderboard' && path !== '/api/submit-score')
          return next()
        if (
          !process.env.DATABASE_URL &&
          (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
        ) {
          res.setHeader('X-Offline', '1')
          res.end('{}')
          return
        }
        try {
          const request = req as Request
          if (path === '/api/leaderboard') return await leaderboard(request, res)
          let body = ''
          for await (const part of req) {
            body += part
            if (body.length > (path === '/api/account' ? 24000 : 2048)) {
              res.writeHead(413).end()
              return
            }
          }
          request.body = JSON.parse(body || 'null') as unknown
          if (path === '/api/account') return await account(request, res)
          await submit(request, res)
        } catch {
          res.writeHead(400).end()
        }
      })
    },
  }
}
