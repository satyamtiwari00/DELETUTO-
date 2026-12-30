// Reproducible, same-origin model assets. No runtime calls to third-party services.
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const upstream = 'https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/'
const root = new URL('../public/voice/tinyasr-v1/', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('../src/services/mentor/tinyasrManifest.json', import.meta.url), 'utf8'))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
await mkdir(root, { recursive: true })
for (const [file, entry] of Object.entries(manifest)) {
  let bytes
  try {
    const local = Buffer.concat(await Promise.all(entry.parts.map(part => readFile(new URL(part, root)))))
    if (local.length === entry.bytes && hash(local) === entry.sha256) { console.log('Voice asset verified:', file); continue }
  } catch {}
  const url = upstream + (file.endsWith('.wasm') ? 'web/' : 'models/') + file
  console.log('Downloading pinned voice asset:', file)
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(180000) })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      bytes = Buffer.from(await response.arrayBuffer())
      break
    } catch (error) {
      if (attempt === 3) throw error
      await new Promise(resolve => setTimeout(resolve, attempt * 1000))
    }
  }
  if (!bytes || bytes.length !== entry.bytes || hash(bytes) !== entry.sha256) throw new Error('Pinned TinyASR asset integrity mismatch: ' + file)
  for (const [i, part] of entry.parts.entries()) await writeFile(new URL(part, root), bytes.subarray(i * 8 * 1024 * 1024, (i + 1) * 8 * 1024 * 1024))
}
