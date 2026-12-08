import type { Challenge, CriterionResult, EvalResult, Submission } from '../types'
import { clamp, wordCount } from './utils'

export const PASS_PERCENT = 70
export const MIN_CRITERION = 2

export function scorePercent(challenge: Challenge, criteria: CriterionResult[]) {
  const total = challenge.criteria.reduce((s, c) => s + c.weight, 0)
  const got = challenge.criteria.reduce((s, c) => {
    const r = criteria.find((x) => x.id === c.id)
    return s + c.weight * ((r?.score ?? 0) / 4)
  }, 0)
  return Math.round((got / total) * 100)
}

export function isPassing(challenge: Challenge, criteria: CriterionResult[]) {
  const percent = scorePercent(challenge, criteria)
  const floorOk = challenge.criteria.every((c) => (criteria.find((x) => x.id === c.id)?.score ?? 0) >= MIN_CRITERION)
  return percent >= PASS_PERCENT && floorOk
}

/**
 * Transparent, rule-based check. It does NOT read the project. It caps the learner's
 * own self-assessment using completeness signals and says so in the result.
 */
export function evaluateRules(challenge: Challenge, submission: Submission): EvalResult {
  const total = challenge.deliverables.length
  const done = challenge.deliverables.filter((d) => submission.deliverablesDone.includes(d.id))
  const missing = challenge.deliverables.filter((d) => !submission.deliverablesDone.includes(d.id))
  const completeness = total ? done.length / total : 1
  const words = wordCount(submission.explanation)
  const hasEvidence = Boolean(submission.url.trim()) || submission.evidence.trim().length >= 40
  const explained = words >= 60

  let cap = 2
  if (completeness >= 0.75 && hasEvidence) cap = 3
  if (completeness === 1 && hasEvidence && explained) cap = 4

  const criteria: CriterionResult[] = challenge.criteria.map((c) => {
    const self = clamp(Math.round(submission.selfScores[c.id] ?? 1), 1, 4)
    const score = Math.min(self, cap)
    const capped = score < self
    return {
      id: c.id,
      score,
      comment: capped
        ? `You rated this ${self}/4. Capped at ${cap}/4 because completeness checks are not fully met.`
        : `Self-rated ${self}/4 and consistent with completeness checks.`,
    }
  })

  const strengths: string[] = []
  const gaps: string[] = []
  if (done.length === total) strengths.push(`All ${total} deliverables marked complete.`)
  else if (done.length > 0) strengths.push(`${done.length} of ${total} deliverables marked complete.`)
  if (hasEvidence) strengths.push('Evidence provided as a link or a described artefact.')
  if (explained) strengths.push(`Explanation is substantial (${words} words).`)
  if (submission.aiUse.used && submission.aiUse.how.trim().length >= 20) strengths.push('AI use is disclosed with how it was used.')

  missing.forEach((d) => gaps.push(`Deliverable not marked complete: ${d.label}.`))
  if (!hasEvidence) gaps.push('No project link, and evidence description is under 40 characters.')
  if (!explained) gaps.push(`Explanation is short (${words} words). Aim for 60 or more.`)
  criteria.forEach((r) => {
    const def = challenge.criteria.find((c) => c.id === r.id)!
    if (r.score < 3) gaps.push(`${def.label} is rated ${r.score}/4.`)
  })

  const suggestions = criteria
    .filter((r) => r.score < 4)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map((r) => challenge.criteria.find((c) => c.id === r.id)!.improvement)

  return {
    kind: 'rules',
    createdAt: new Date().toISOString(),
    criteria,
    percent: scorePercent(challenge, criteria),
    passed: isPassing(challenge, criteria),
    strengths,
    gaps,
    suggestions,
    note: 'Rule-based check: your self-assessment capped by completeness. It does not read your project and is not an independent review.',
  }
}

/** Extracts the first JSON object from a model reply, tolerating code fences. */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end <= start) throw new Error('No JSON object found')
  return JSON.parse(candidate.slice(start, end + 1))
}

const strList = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim()).slice(0, 8) : []

export function parseAiEvaluation(reply: string, challenge: Challenge, model?: string): EvalResult {
  const raw = extractJson(reply) as Record<string, unknown>
  const list = Array.isArray(raw.criteria) ? (raw.criteria as Record<string, unknown>[]) : []
  const criteria: CriterionResult[] = challenge.criteria.map((c) => {
    const hit = list.find((x) => x.id === c.id)
    if (!hit || typeof hit.score !== 'number') throw new Error(`Missing score for ${c.id}`)
    return {
      id: c.id,
      score: clamp(Math.round(hit.score), 0, 4),
      comment: typeof hit.comment === 'string' ? hit.comment.trim().slice(0, 400) : '',
    }
  })
  return {
    kind: 'ai',
    createdAt: new Date().toISOString(),
    criteria,
    percent: scorePercent(challenge, criteria),
    passed: isPassing(challenge, criteria),
    strengths: strList(raw.strengths),
    gaps: strList(raw.gaps),
    suggestions: strList(raw.suggestions),
    model,
    note: 'AI feedback on the text you submitted. The model cannot open links or run your project, so it judges your written explanation and evidence only.',
  }
}
