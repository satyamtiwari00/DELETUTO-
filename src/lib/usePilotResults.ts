import { useEffect, useState } from 'react'
import { assessPilot, PILOT_KEY, readPilotData, webTasks } from './webPilot'

function readResults() {
  try {
    const data = readPilotData(localStorage.getItem(PILOT_KEY))
    return webTasks.flatMap(task => {
      const record = data[task.id]
      if (!record) return []
      const latest = assessPilot(task, record.latest)
      const proof = record.submitted ?? (latest.passed ? record.latest : undefined)
      return [{ task, record, latest, proof }]
    })
  } catch { return null }
}

export function usePilotResults() {
  const [results, setResults] = useState(readResults)
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === PILOT_KEY || event.key === null) setResults(readResults())
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  return results
}
