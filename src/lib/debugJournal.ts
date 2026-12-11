export const MAX_DEBUG_ENTRIES = 8
export const MAX_DEBUG_FIELD = 400

export const journalFields = ['problem', 'attempt', 'result', 'next'] as const
export type DebugInput = Record<(typeof journalFields)[number], string>
export type DebugEntry = DebugInput & { id: string; at: string; version: number }

export function readDebugInput(raw: unknown): DebugInput | null {
  if (!raw || typeof raw !== 'object') return null
  const values = raw as Partial<Record<keyof DebugInput, unknown>>
  const cleaned = {} as DebugInput
  for (const key of journalFields) {
    const v = values[key]
    if (typeof v !== 'string' || v.length > MAX_DEBUG_FIELD || !v.trim()) return null
    cleaned[key] = v.trim()
  }
  return cleaned
}

export function readDebugEntries(raw: unknown): DebugEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const entries: DebugEntry[] = []
  const seen = new Set<string>()
  for (const candidate of raw.slice(0, MAX_DEBUG_ENTRIES)) {
    const cleaned = readDebugInput(candidate)
    if (!cleaned) continue
    const { id, at, version } = candidate
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) || seen.has(id)) continue
    if (typeof at !== 'string' || at.length > 32 || !Number.isFinite(Date.parse(at))) continue
    if (!Number.isSafeInteger(version) || version < 1) continue
    entries.push({ ...cleaned, id, at, version })
    seen.add(id)
  }
  return entries.length ? entries : undefined
}
