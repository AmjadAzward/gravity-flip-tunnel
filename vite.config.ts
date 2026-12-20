import { localApi } from './server/dev.js'
import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode }) => {
  const base = (loadEnv(mode, process.cwd()).VITE_SITE_URL || 'http://localhost:5173').replace(
    /\/$/,
    '',
  )
  return {
    define: {
      'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(
        loadEnv(mode, process.cwd()).VITE_CLERK_PUBLISHABLE_KEY ||
          process.env.CLERK_PUBLISHABLE_KEY ||
          process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
          '',
      ),
    },
    build: { chunkSizeWarningLimit: 650 },
    plugins: [
      localApi(loadEnv(mode, process.cwd(), ['SUPABASE_', 'DATABASE_URL', 'CLERK_'])),
      {
        name: 'social-links',
        transformIndexHtml(html) {
          return html.replaceAll('__SITE__', new URL(base).origin)
        },
      },
    ],
  }
})
