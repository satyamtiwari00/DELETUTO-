import type { EvalResult, Evaluation, Progress, Submission } from '../types'

export const latestSubmission = (p?: Progress): Submission | undefined => p?.submissions[p.submissions.length - 1]

export const effectiveResult = (ev?: Evaluation): EvalResult | undefined => ev?.ai ?? ev?.rules

export function latestResult(p?: Progress): { submission: Submission; evaluation: Evaluation; result: EvalResult } | undefined {
  const submission = latestSubmission(p)
  const evaluation = submission && p?.evaluations[submission.id]
  const result = effectiveResult(evaluation)
  return submission && evaluation && result ? { submission, evaluation, result } : undefined
}
