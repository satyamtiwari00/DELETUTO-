import { readPilotData, type PilotData } from './webPilot'

export type SyncSnapshot = { revision: number; data: PilotData }

export function decodeSnapshot(value: { revision: number; data: unknown } | null): SyncSnapshot {
  if (!value) return { revision: 0, data: {} }
  if (!Number.isSafeInteger(value.revision) || value.revision < 1 || !value.data || typeof value.data !== 'object' || Array.isArray(value.data)) {
    throw new Error('Invalid cloud progress.')
  }
  const data = readPilotData(JSON.stringify(value.data))
  if (Object.keys(data).length !== Object.keys(value.data).length) throw new Error('Invalid cloud progress.')
  return { revision: value.revision, data }
}

// Import only missing challenges; keep both copies for overlapping work.
export function importMissingAttempts(cloud: PilotData, local: PilotData) {
  const missing = Object.entries(local).filter(([id]) => !Object.prototype.hasOwnProperty.call(cloud, id))
  return { data: { ...local, ...cloud }, count: missing.length }
}
