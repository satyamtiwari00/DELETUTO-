import { useState, type FormEvent } from 'react'
import { appendSourceSummary, decisionLabel, readSourceCheck, SOURCE_FIELDS, SOURCE_MAX, type SourceCheck as Check } from '../lib/sourceCheck'
import { Button, TextArea } from './ui'

type Entry = Omit<Check, 'decision'> & { decision: Check['decision'] | '' }
const empty: Entry = { claim: '', reference: '', locator: '', finding: '', decision: '' }
const fields = {
  claim: ['Claim from your script', 'Write the one fact you plan to say.'],
  reference: ['Source title or link', 'Use an original source. For a book, include the author and title.'],
  locator: ['Page, section or timestamp', 'Write exactly where someone else can find the information.'],
  finding: ['What does the source actually say?', 'Describe what it confirms, contradicts or leaves out.'],
} as const

export function SourceCheck({ saved, locked, evidence, onSave, onAppend }: {
  saved?: Check
  locked: boolean
  evidence: string
  onSave(check: Check | undefined): void
  onAppend(text: string): void
}) {
  const [entry, setEntry] = useState<Entry>(saved ?? empty)
  const [remove, setRemove] = useState(false)
  const [notice, setNotice] = useState('')
  const check = readSourceCheck(entry)
  const changed = JSON.stringify(check) !== JSON.stringify(saved)
  const append = saved && appendSourceSummary(evidence, saved)

  function save(e: FormEvent) {
    e.preventDefault()
    if (!check || locked) return
    onSave(check)
    setEntry(check)
    setNotice('Source check saved in this browser.')
  }
  return <section className="space-y-4">
    <h2 className="text-base">Check one claim</h2>
    <p className="text-sm leading-6 text-text-2">Compare one claim from your script with an original source. Decide whether to keep, revise or drop it before editing the video.</p>
    <p className="text-xs leading-5 text-text-3">This is your own check. DELETUTO does not open links, judge sources, or verify facts automatically. The log stays in this browser. If you add the summary to your draft and later request AI feedback, the summary may be sent to the mentor service.</p>
    {locked && <p className="text-sm text-text-2">The source check is read-only for this version.</p>}
    <form className="space-y-3" onSubmit={save}>
      {SOURCE_FIELDS.map(key => <label className="block text-sm text-text-2" key={key}>
        <span className="mb-1 block text-text">{fields[key][0]}</span>
        <TextArea rows={2} disabled={locked} required maxLength={SOURCE_MAX} placeholder={fields[key][1]}
          value={entry[key]} onChange={e => setEntry({ ...entry, [key]: e.target.value })} />
      </label>)}
      <label className="block text-sm text-text-2">
        <span className="mb-1 block text-text">My decision</span>
        <select className="field w-full" required disabled={locked} value={entry.decision}
          onChange={e => setEntry({ ...entry, decision: e.target.value as Entry['decision'] })}>
          <option value="">Choose a decision</option>
          {Object.entries(decisionLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      {!locked && <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!check || !changed}>Save source check</Button>
        {saved && (remove ? <>
          <Button type="button" size="sm" onClick={() => { onSave(undefined); setEntry(empty); setRemove(false); setNotice('Source check removed. Draft evidence was not changed.') }}>Confirm removal</Button>
          <Button type="button" size="sm" onClick={() => setRemove(false)}>Cancel removal</Button>
        </> : <Button type="button" size="sm" onClick={() => setRemove(true)}>Remove check</Button>)}
      </div>}
    </form>
    {!locked && saved && !changed && append && <div className="space-y-2 rounded-card border border-ink-line p-3">
      <p className="text-sm text-text-2">Optional: add your saved summary to the end of the submission's evidence description.</p>
      {append.kind === 'ready' ? <Button size="sm" onClick={() => { onAppend(append.text); setNotice('Source summary added to draft evidence.') }}>Add summary to draft</Button>
        : <p className="text-sm text-text-2">{append.kind === 'duplicate' ? 'This summary is already in your draft.' : 'Your draft is too long to append this summary. Shorten the evidence description first.'}</p>}
    </div>}
    <p role="status" className="text-sm text-text-2">{notice}</p>
  </section>
}
