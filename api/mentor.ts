import { handleMentor } from './_lib/mentorCore.js'

// Minimal request/response shapes so no extra runtime or type package is needed.
interface Req {
  method?: string
  body?: unknown
  headers: Record<string, string | string[] | undefined>
  socket?: { remoteAddress?: string }
}
interface Res {
  setHeader(name: string, value: string): void
  status(code: number): Res
  json(body: unknown): void
}

export default async function handler(req: Req, res: Res) {
  const fwd = req.headers['x-forwarded-for']
  const first = (Array.isArray(fwd) ? fwd[0] : fwd ?? '').split(',')[0].trim()
  const ip = first || req.socket?.remoteAddress || 'unknown'

  try {
    const out = await handleMentor({
      method: req.method ?? 'GET',
      body: req.body,
      ip,
      env: process.env,
    })
    res.setHeader('Cache-Control', 'no-store')
    for (const [k, v] of Object.entries(out.headers ?? {})) res.setHeader(k, v)
    res.status(out.status).json(out.body)
  } catch {
    res.setHeader('Cache-Control', 'no-store')
    res.status(500).json({ error: 'internal', message: 'Unexpected server error.' })
  }
}
