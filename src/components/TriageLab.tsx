import { useState } from 'react'
import { ClipboardCopy, FlaskConical } from 'lucide-react'
import { Badge, Button, ButtonLink, TextArea } from './ui'
import {
  addTriageEvidence, casePassed, categoryName, checkTriage, priorityName, recordTriageRun,
  TRIAGE_INPUT_LIMIT, triageCases, triageCount, triagePacket, type TriageRuns,
} from '../lib/triageLab'

export function TriageLab({ runs, evidence, locked, submitTo, onRun, onEvidence }: {
  runs?: TriageRuns
  evidence: string
  locked: boolean
  submitTo: string
  onRun: (runs: TriageRuns) => void
  onEvidence: (evidence: string) => void
}) {
  const [raw, setRaw] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const first = runs && triageCount(runs.baseline)
  const latest = runs && triageCount(runs.latest)
  const count = triageCases.length
  const delta = latest !== undefined && first !== undefined ? latest - first : 0
  const merged = runs && addTriageEvidence(evidence, runs)
  const added = !!merged && merged === evidence

  async function copyCases() {
    try {
      await navigator.clipboard.writeText(triagePacket)
      setStatus('Examples copied. Paste them below your prompt.')
    } catch {
      setStatus('Select and copy the text below.')
      document.getElementById('triage-cases-text')?.focus()
    }
  }

  function runCheck() {
    setStatus('')
    const checked = checkTriage(raw)
    if ('error' in checked) { setError(checked.error); return }
    setError('')
    onRun(recordTriageRun(runs, checked.results))
    setRaw('')
    setStatus('Check complete. See how each case did below.')
  }

  function saveEvidence() {
    if (!merged || locked) return
    onEvidence(merged)
    setStatus('Results added to your submission draft.')
  }

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <p className="mb-2 flex items-center gap-2 text-sm text-teal"><FlaskConical size={16} aria-hidden /> Test your work</p>
        <h2 className="text-xl">Find where your prompt falls short</h2>
        <p className="mt-2 text-sm leading-6 text-text-2">Ask your AI tool to sort six fictional customer messages. Test its response here, revise your prompt where it missed, and try the same cases again.</p>
      </div>
      {!locked && <>
        <section aria-labelledby="triage-cases-heading" className="space-y-3">
          <h3 id="triage-cases-heading" className="text-base">1. Give your AI tool the examples</h3>
          <p className="text-sm leading-6 text-text-2">
            Explain how your prompt should choose a category and priority. For this store, a formal complaint that also asks for a refund is urgent. Send your prompt and the examples below to your AI tool.
          </p>
          <TextArea id="triage-cases-text" aria-label="Six fictional cases and the response format" value={triagePacket} readOnly rows={6} />
          <Button onClick={copyCases}><ClipboardCopy size={15} aria-hidden /> Copy examples</Button>
        </section>
        <section aria-labelledby="triage-answer-heading" className="space-y-3">
          <h3 id="triage-answer-heading" className="text-base"><label htmlFor="triage-answer">2. Paste the AI response here</label></h3>
          <p className="text-sm leading-6 text-text-2">Paste only the response array. This check does not run a model. It runs in your browser and saves only the results, not the full response. Do not include real customer details.</p>
          <TextArea id="triage-answer" value={raw} maxLength={TRIAGE_INPUT_LIMIT} rows={6} aria-describedby={error ? 'triage-error' : undefined}
            aria-invalid={!!error} placeholder="Paste the response from your AI tool"
            onChange={e => { setRaw(e.target.value); setError('') }} />
          {error && <p id="triage-error" role="alert" className="text-sm text-bad">{error}</p>}
          <Button variant="primary" onClick={runCheck}>{runs ? 'Check again' : 'Check response'}</Button>
        </section>
      </>}
      {status && <p role="status" className="text-sm text-teal">{status}</p>}
      {runs && <section aria-labelledby="triage-results" className="space-y-3">
        <h3 id="triage-results" className="text-base">3. Compare your first and latest attempts</h3>
        <p className="text-sm tabular text-text-2">First attempt: {first}/{count} · Latest attempt: {latest}/{count} · Attempts: {runs.attempts}</p>
        {runs.attempts > 1 && <p className="text-sm text-text-2">
          {delta > 0 ? `${delta} more passed` : delta < 0 ? `${-delta} fewer passed` : 'Total unchanged.'}
        </p>}
        <ul className="grid gap-2 sm:grid-cols-2">
          {triageCases.map((c, i) => {
            const row = runs.latest[i]
            const ok = casePassed(row)
            const before = casePassed(runs.baseline[i])
            return <li key={c.id} className="rounded-card border border-ink-line p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{c.name}</span>
                <Badge tone={ok ? 'teal' : 'amber'}>{ok ? 'Correct' : row.present ? 'Needs improvement' : 'No response'}</Badge>
                {runs.attempts > 1 && ok !== before && <Badge>{ok ? 'Fixed this time' : 'Missed this time'}</Badge>}
              </div>
              {!ok && <>
                {row.present && <p className="mt-2 text-text-2">
                  Category: {row.categoryOk ? 'Correct' : 'Incorrect'} · Priority: {row.priorityOk ? 'Correct' : 'Incorrect'}
                </p>}
                <p className="mt-2 text-text-2">Expected: {categoryName[c.category]} · {priorityName[c.priority]}</p>
                <p className="mt-2 text-text-2">{row.present ? c.hint : `Ask for one result per case ID. The response is missing ${c.id}.`}</p>
              </>}
            </li>
          })}
        </ul>
        <p className="text-xs leading-5 text-text-3">These results apply only to the six examples. DELETUTO does not verify who produced the response or whether your prompt works on other messages.</p>
        {!locked && <div className="flex flex-wrap items-center gap-2">
          <Button disabled={added || !merged} onClick={saveEvidence}>{added ? 'Results added to draft' : 'Add results to draft'}</Button>
          {added && <ButtonLink to={submitTo}>Open submission draft</ButtonLink>}
          {!merged && <p className="text-xs text-warn">There is not enough space in the draft. Your notes are unchanged. Open the submission to make room.</p>}
        </div>}
      </section>}
      {locked && !runs && <p className="text-sm text-text-2">No checks have been run for this project yet.</p>}
    </div>
  )
}
