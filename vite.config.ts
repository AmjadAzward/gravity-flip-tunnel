import { localApi } from './server/dev.js'
import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode }) => {
  const base = (loadEnv(mode, process.cwd()).VITE_SITE_URL || 'http://localhost:5173').replace(
    /\/$/,
    '',
  )
  return {
    build: { chunkSizeWarningLimit: 650 },
    plugins: [
      localApi(loadEnv(mode, process.cwd(), ['SUPABASE_', 'DATABASE_URL'])),
      {
        name: 'social-links',
        transformIndexHtml(html) {
          return html.replaceAll('__SITE__', new URL(base).origin)
        },
      },
    ],
  }
})
