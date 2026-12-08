import { describe, it, expect, vi, afterEach } from 'vitest'
import handler from '../netlify/functions/mentor.mts'

describe('Netlify mentor adapter', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('reports that the key is absent and does not expose it', async () => {
    vi.stubGlobal('Netlify', { env: { get: () => undefined } })
    const response = await handler(new Request('https://example.com/api/mentor'), { ip: '127.0.0.1' })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ configured: false })
  })
  it('validates requests before calling NVIDIA', async () => {
    vi.stubGlobal('Netlify', { env: { get: (key: string) => key === 'NVIDIA_NIM_API_KEY' ? 'test-key' : undefined } })
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const response = await handler(new Request('https://example.com/api/mentor', { method: 'POST', body: '{bad json' }), { ip: '127.0.0.2' })
    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
