import { localApi } from './server/dev.js'
import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode }) => {
  const base = (loadEnv(mode, process.cwd()).VITE_SITE_URL || 'http://localhost:5173').replace(
    /\/$/,
    '',
  )
  return {
    define: {
      'import.meta.env.RANKINGS_OFFLINE': JSON.stringify(
        Boolean(
          process.env.VERCEL &&
          !(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
        ),
      ),
    },
    build: { chunkSizeWarningLimit: 650 },
    plugins: [
      localApi(loadEnv(mode, process.cwd(), 'SUPABASE_')),
      {
        name: 'social-links',
        transformIndexHtml(html) {
          return html.replaceAll('__SITE__', new URL(base).origin)
        },
      },
    ],
  }
})
