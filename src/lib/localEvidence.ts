/** Evidence stays local. Blobs never enter submission JSON, evaluation or mentor requests. */
export const FILE_LIMIT = 4 * 1024 * 1024
export const SLOT_LIMIT = 3
const STORAGE_LIMIT = 60 * 1024 * 1024
const DB = 'doloop-evidence'
const STORE = 'versions'
export const ACCEPT = '.png,.jpg,.jpeg,.webp,.pdf'
export const STORAGE_ERROR = 'इस ब्राउज़र में फ़ाइलें पढ़ या सहेज नहीं पाए।'
export const QUOTA_ERROR = 'इस ब्राउज़र में दूलूप की प्रमाण फ़ाइलों की ६० एमबी सीमा पूरी हो गई है।'
type Kind = 'image/png' | 'image/jpeg' | 'image/webp' | 'application/pdf'
export interface EvidenceFile { id: string; name: string; kind: Kind; blob: Blob }
interface Slot { challenge: string; version: number; files: EvidenceFile[]; bytes: number }
const kinds: Record<string, Kind> = { png: 'image/png', jpeg: 'image/jpeg', jpg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf' }

function match(bytes: Uint8Array, prefix: number[], offset = 0) {
  return prefix.every((n, i) => bytes[offset + i] === n)
}
export function identifyEvidence(name: string, bytes: Uint8Array): Kind | undefined {
  const dot = name.lastIndexOf('.')
  if (dot < 1) return undefined
  const format = name.slice(dot + 1).toLowerCase()
  const kind = Object.hasOwn(kinds, format) ? kinds[format] : undefined
  if (kind === 'image/png' && match(bytes, [137,80,78,71,13,10,26,10])) return kind
  if (kind === 'image/jpeg' && match(bytes, [255,216,255])) return kind
  if (kind === 'image/webp' && match(bytes, [82,73,70,70]) && match(bytes, [87,69,66,80], 8)) return kind
  if (kind === 'application/pdf' && match(bytes, [37,80,68,70,45])) return kind
}
export async function prepareEvidence(file: File): Promise<EvidenceFile> {
  if (file.size > FILE_LIMIT || file.size < 1) throw new Error('हर फ़ाइल ४ एमबी या उससे छोटी होनी चाहिए और खाली नहीं हो सकती।')
  const kind = identifyEvidence(file.name, new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  if (!kind) throw new Error('केवल सही पीएनजी, जेपीईजी, वेबपी या पीडीएफ़ फ़ाइल जोड़ सकते हो।')
  // Use the checked type, not the supplied MIME type or an external URL.
  const name = file.name.replace(/[\/\\\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '_')
  const dot = name.lastIndexOf('.')
  return { id: crypto.randomUUID(), kind, name: name.slice(0, Math.min(100, dot)) + name.slice(dot), blob: file.slice(0, file.size, kind) }
}
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let req: IDBOpenDBRequest
    try { req = indexedDB.open(DB, 1) } catch { reject(new Error(STORAGE_ERROR)); return }
    let failed = false
    const fail = () => { failed = true; reject(new Error(STORAGE_ERROR)) }
    req.onblocked = fail
    req.onerror = fail
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: ['challenge', 'version'] })
    req.onsuccess = () => { if (failed) req.result.close(); else resolve(req.result) }
  })
}
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore, result: (value: T) => void, fail: () => void) => void): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      let outcome: T
      let overQuota = false
      tx.oncomplete = () => resolve(outcome)
      tx.onabort = () => reject(new Error(overQuota ? QUOTA_ERROR : STORAGE_ERROR))
      work(tx.objectStore(STORE), value => { outcome = value }, () => { overQuota = true; tx.abort() })
    })
  } finally { db.close() }
}
// A revision inherits the nearest prior slot. An explicit empty slot means the
// learner removed files from this revision, not from the past version.
export function readEvidence(challenge: string, version: number): Promise<EvidenceFile[]> {
  return run('readonly', (s, result) => {
    const r = s.openCursor(IDBKeyRange.bound([challenge, 1], [challenge, version]), 'prev')
    r.onsuccess = () => result((r.result?.value as Slot | undefined)?.files ?? [])
  })
}
export function writeEvidence(challenge: string, version: number, files: EvidenceFile[]): Promise<void> {
  return run('readwrite', (s, result, fail) => {
    const bytes = files.reduce((total, f) => total + f.blob.size, 0)
    const r = s.openCursor()
    let used = 0
    r.onsuccess = () => {
      const cursor = r.result
      if (cursor) {
        const row = cursor.value as Slot
        if (!(row.challenge === challenge && row.version === version)) used += row.bytes
        cursor.continue()
      } else if (used + bytes > STORAGE_LIMIT) fail()
      else {
        s.put({ challenge, version, files, bytes } satisfies Slot)
        result(undefined)
      }
    }
  })
}
export function clearEvidence(): Promise<void> {
  // With no IndexedDB facility there could be no attachments from this version.
  if (!globalThis.indexedDB) return Promise.resolve()
  return run('readwrite', (s, result) => { s.clear(); result(undefined) })
}
