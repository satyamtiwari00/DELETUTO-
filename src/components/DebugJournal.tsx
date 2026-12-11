import { useState, type FormEvent } from 'react'
import { Button, Card, TextArea } from './ui'
import { formatDate } from '../lib/utils'
import { journalFields, MAX_DEBUG_ENTRIES, MAX_DEBUG_FIELD, readDebugInput, type DebugEntry, type DebugInput } from '../lib/debugJournal'

const blank: DebugInput = { problem: '', attempt: '', result: '', next: '' }
const labels: Record<keyof DebugInput, string> = {
  problem: 'What went wrong?',
  attempt: 'What did you try?',
  result: 'What happened?',
  next: 'What will you do next?',
}
const examples: DebugInput = {
  problem: 'The example caption covered the main visual.',
  attempt: 'I moved the caption into the empty space.',
  result: 'The visual is clear, but small text is hard to read.',
  next: 'Increase the font size and check on a phone.',
}

export function DebugJournal({ entries = [], locked, onAdd, onRemove }: {
  entries?: DebugEntry[]
  locked: boolean
  onAdd(input: DebugInput): void
  onRemove(id: string): void
}) {
  const [form, setForm] = useState<DebugInput>(blank)
  const [remove, setRemove] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const full = entries.length >= MAX_DEBUG_ENTRIES
  function add(event: FormEvent) {
    event.preventDefault()
    const input = readDebugInput(form)
    if (!input || locked || full) return
    onAdd(input)
    setForm(blank)
    setNotice('Journal entry added.')
  }
  return <Card as="section" className="p-4 sm:p-6">
    <h2 className="text-base">Debug journal</h2>
    <p className="mt-1 text-sm text-text-2">When you get stuck, record one attempt and decide what to try next.</p>
    <p className="mt-2 text-xs leading-relaxed text-text-3">Saved in this browser. Included in your progress export, but not sent to the mentor or added to your submission.</p>
    {locked ? <p className="mt-3 text-sm text-text-2">Journal entries are read-only for this version.</p> :
      full ? <p className="mt-3 text-sm text-text-2">This journal is full. Remove an entry to add another.</p> :
      <form className="mt-4 space-y-3" onSubmit={add}>
        {journalFields.map(field => <label className="block text-sm text-text-2" key={field}>
          <span className="mb-1 block">{labels[field]}</span>
          <TextArea rows={2} required maxLength={MAX_DEBUG_FIELD} placeholder={examples[field]} value={form[field]}
            onChange={e => setForm({ ...form, [field]: e.target.value })} />
        </label>)}
        <Button type="submit" size="sm" disabled={!readDebugInput(form)}>Add journal entry</Button>
      </form>}
    <p role="status" className="mt-2 text-sm text-text-2">{notice}</p>
    {entries.length > 0 && <ol aria-label="Saved journal entries" className="mt-4 space-y-3">
      {[...entries].reverse().map(entry => <li key={entry.id} className="rounded-card border border-ink-line p-3">
        <p className="mb-1 text-xs text-text-3">Version {entry.version} · {formatDate(entry.at)}</p>
        <dl className="space-y-1.5 text-sm">
          {journalFields.map(field => <div key={field}>
            <dt className="font-medium text-text">{labels[field]}</dt>
            <dd className="whitespace-pre-wrap break-words text-text-2">{entry[field]}</dd>
          </div>)}
        </dl>
        {!locked && (remove === entry.id ?
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => { onRemove(entry.id); setRemove(null); setNotice('Journal entry removed.') }}>Confirm removal</Button>
            <Button type="button" size="sm" onClick={() => setRemove(null)}>Cancel</Button>
          </div> : <Button type="button" size="sm" className="mt-2" onClick={() => setRemove(entry.id)}>Remove entry</Button>)}
      </li>)}
    </ol>}
  </Card>
}
