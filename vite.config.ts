import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Local-only helper: serves /api/mentor during `npm run dev` and `npm run preview`
 * by running the exact same handler that Vercel runs in production. Server env vars
 * (NVIDIA_NIM_API_KEY) are read from .env.local and never reach the browser bundle.
 */
function mentorDevApi(env: Record<string, string>): Plugin {
  const attach = (server: {
    middlewares: { use: (path: string, fn: (req: any, res: any) => void) => void }
    ssrLoadModule?: (id: string) => Promise<any>
  }) => {
    server.middlewares.use('/api/mentor', async (req, res) => {
      try {
        const chunks: Buffer[] = []
        let size = 0
        for await (const chunk of req) {
          size += chunk.length
          if (size > 256_000) {
            res.statusCode = 413
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'too_large', message: 'Request body is too large.' }))
            return
          }
          chunks.push(chunk)
        }
        const raw = Buffer.concat(chunks).toString('utf8')
        let body: unknown = undefined
        if (raw) {
          try {
            body = JSON.parse(raw)
          } catch {
            body = raw
          }
        }
        const mod = server.ssrLoadModule
          ? await server.ssrLoadModule('/api/_lib/mentorAccess.ts')
          : await import('./api/_lib/mentorAccess.ts')
        const out = await mod.handleServerMentor({
          method: req.method ?? 'GET',
          body,
          ip: req.socket?.remoteAddress ?? 'local',
          env: { ...process.env, ...env },
        }, req.headers.authorization)
        res.statusCode = out.status
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, String(v))
        res.end(JSON.stringify(out.body))
      } catch {
        console.error('[mentor-dev] handler failed')
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: 'internal', message: 'Mentor endpoint failed to run.' }))
      }
    })
  }
  return {
    name: 'doloop-mentor-dev-api',
    configureServer: attach as never,
    configurePreviewServer(server) {
      // Preview serves the built bundle; load the TS handler through Vite's node loader.
      attach({ middlewares: server.middlewares as never })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Empty prefix loads every variable from .env files, but only for the dev server
  // middleware above. Only VITE_-prefixed vars are ever exposed to client code.
  const env = loadEnv(mode, process.cwd(), '')
  // A runtime check in the browser is too late to prevent bundling a misplaced secret.
  const url = env.VITE_DOLOOP_SUPABASE_URL
  if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) {
    throw new Error('Use the public Supabase project URL without credentials or parameters.')
  }
  const key = env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY
  if (key && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error('Use only a Supabase publishable key in the public build settings.')
  }
  if (env.VITE_NVIDIA_NIM_API_KEY) throw new Error('NVIDIA_NIM_API_KEY must be server-only.')
  return {
    plugins: [react(), mentorDevApi(env)],
    build: { sourcemap: false },
    test: { environment: 'node', include: ['tests/**/*.test.ts'] },
  }
})
