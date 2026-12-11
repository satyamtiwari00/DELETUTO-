import { useState } from 'react'
import { Button, ButtonLink, TextInput } from './ui'
import { appendDataPracticeEvidence, checkDataPractice, dataPracticeEvidence, exercises } from '../lib/dataPractice'

export function DataPracticeCheck({ challengeId, evidence, locked, onEvidence }: {
  challengeId: string
  evidence: string
  locked: boolean
  onEvidence: (text: string) => void
}) {
  const exercise = exercises[challengeId]
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [choice, setChoice] = useState('')
  const [results, setResults] = useState<ReturnType<typeof checkDataPractice>>()
  if (!exercise) return null
  const inputs = [...exercise.rows.map(row => ({ id: row.id, label: row.label + ' rate' })),
    ...(exercise.overall ? [{ id: 'overall', label: 'Combined rate' }] : [])]
  const block = dataPracticeEvidence(exercise.mode, inputs.length + 1)
  const merged = appendDataPracticeEvidence(evidence, block)
  const saved = merged === evidence
  const passed = !!results?.every(row => row.ok)
  return (
    <div className="min-w-0 space-y-4">
      <h2 className="text-xl">Check your dataset</h2>
      <p className="text-sm text-text-2">These are fictional records. Check your numbers and choice here, then submit your chart and explain your reasoning. This check does not grade your chart or writing.</p>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Fictional practice records</caption>
        <thead><tr className="border-b border-ink-line text-text-3"><th scope="col" className="py-2 pr-2">Location</th>{exercise.columns.map(col => <th scope="col" className="p-2 text-right" key={col}>{col}</th>)}</tr></thead>
        <tbody>{exercise.rows.map(row => <tr className="border-b border-ink-line" key={row.id}>
          <th scope="row" className="py-2 pr-2 font-medium">{row.label}</th>
          <td className="p-2 text-right font-mono">{row.total}</td><td className="p-2 text-right font-mono">{row.success}</td>
        </tr>)}</tbody>
      </table>
      {exercise.minimum !== undefined && <p className="text-sm text-text-2">Allocation rule: among locations with at least {exercise.minimum} requests, select the highest unserved rate. The combined rate still includes all locations.</p>}
      {!locked && <form className="space-y-4" onSubmit={e => { e.preventDefault(); setResults(checkDataPractice(exercise, answers, choice)) }}>
        <p className="text-sm text-text-3">Enter percentages without the percent sign. Round to one decimal place if needed.</p>
        <div className="grid gap-3 sm:grid-cols-2">{inputs.map(({ id, label }) => <label key={id} className="text-sm">
          {label} (%)<TextInput inputMode="decimal" maxLength={12} required value={answers[id] ?? ''} onChange={e => {
            const v = e.target.value
            setAnswers(prev => ({ ...prev, [id]: v })); setResults(undefined)
          }} />
        </label>)}</div>
        <label className="block text-sm">{exercise.choiceLabel}
          <select className="field mt-1 min-h-10" required value={choice} onChange={e => { setChoice(e.target.value); setResults(undefined) }}>
            <option value="">Choose a location</option>
            {exercise.rows.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}
          </select>
        </label>
        <Button type="submit">Check answers</Button>
      </form>}
      {results && <div role="status" className="space-y-2 rounded-control border border-ink-line p-3 text-sm">
        <p>{results.filter(row => row.ok).length}/{results.length} checks passed.</p>
        <ul className="space-y-1">{results.map(row => <li key={row.id}>{row.label}: <span className={row.ok ? 'text-ok' : 'text-warn'}>{row.ok ? 'Correct' : 'Review this answer'}</span></li>)}</ul>
      </div>}
      {saved && <p role="status" className="text-sm text-teal">{locked ? 'A passed dataset check was saved with this project.' : 'Passed check saved to your submission draft.'}</p>}
      {!locked && (saved || passed) && <div className="flex flex-wrap items-center gap-2">
        {!saved && <Button onClick={() => { if (passed && merged) onEvidence(merged) }} disabled={!merged}>Add passed check to draft</Button>}
        {!saved && !merged && <span className="text-sm text-warn">Not enough draft space. Existing evidence was not changed.</span>}
        <ButtonLink to={'/submit/' + challengeId}>Open submission draft</ButtonLink>
      </div>}
    </div>
  )
}
