// Run after npm run build and npm run preview -- --host 127.0.0.1 --port 4188.
// Only exercise the local static preview. No credentials or provider calls.
import { readFileSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const paths = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/index-[\w-]+\.(?:js|css))"/g)].map(m => m[1]))]
if (paths.length !== 2) throw Error('Expected entry JS and CSS')
const assets = new Map(paths.map(path => [path, readFileSync('dist' + path)]))
async function get(path) {
  const response = await fetch('http://127.0.0.1:4188' + path, {
    redirect: 'error', signal: AbortSignal.timeout(30000),
  })
  const bytes = Buffer.from(await response.arrayBuffer())
  if (!response.ok || (assets.has(path) ? !bytes.equals(assets.get(path)) : !bytes.includes(paths[0]))) {
    throw Error(path + ' returned unexpected content or status ' + response.status)
  }
}
const routes = ['/', '/mentor', '/settings', '/challenges', '/journey']
for (const users of [50, 500]) {
  const start = performance.now()
  const results = await Promise.allSettled(Array.from({ length: users }, async (_, i) => {
    await get(routes[i % routes.length])
    for (const path of paths) await get(path)
    return performance.now() - start
  }))
  const times = results.filter(r => r.status === 'fulfilled').map(r => r.value).sort((a,b) => a-b)
  const percentile = p => Math.round(times[Math.ceil(times.length*p)-1])
  console.log({ users, completed: times.length, p50ms: percentile(.5), p95ms: percentile(.95), maxMs: percentile(1) })
  if (times.length !== users) {
    console.error(results.find(r => r.status === 'rejected').reason)
    process.exitCode = 1
  }
}
