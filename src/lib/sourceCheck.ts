export const SOURCE_FIELDS = ['claim', 'reference', 'locator', 'finding'] as const
export const SOURCE_MAX = 300
export const EVIDENCE_MAX = 2000

export type SourceCheck = Record<(typeof SOURCE_FIELDS)[number], string> & {
  decision: 'keep' | 'revise' | 'drop'
}
export const decisionLabel: Record<SourceCheck['decision'], string> = {
  keep: 'Keep the claim', revise: 'Revise the claim', drop: 'Drop the claim',
}

export function readSourceCheck(raw: unknown): SourceCheck | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const value = raw as Record<string, unknown>
  if (value.decision !== 'keep' && value.decision !== 'revise' && value.decision !== 'drop') return undefined
  const clean = { decision: value.decision } as SourceCheck
  for (const key of SOURCE_FIELDS) {
    const text = value[key]
    if (typeof text !== 'string' || text.length > SOURCE_MAX || !text.trim()) return undefined
    clean[key] = text.trim()
  }
  return clean
}

export function sourceSummary(mark: SourceCheck): string {
  return [
    'My source check',
    'Claim: ' + mark.claim,
    'Source: ' + mark.reference,
    'Where to look: ' + mark.locator,
    'What I found: ' + mark.finding,
    'My decision: ' + decisionLabel[mark.decision],
  ].join('\n')
}
export function appendSourceSummary(evidence: string, mark: SourceCheck) {
  const summary = sourceSummary(mark)
  const next = evidence ? evidence + '\n\n' + summary : summary
  if (evidence.includes(summary)) return { kind: 'duplicate' } as const
  if (next.length > EVIDENCE_MAX) return { kind: 'full' } as const
  return { kind: 'ready', text: next } as const
}
