import { useId, useRef, useState } from 'react'
import { CircleCheck, Code2, FileText, Monitor, RotateCcw, Save } from 'lucide-react'
import { EvidenceFiles } from './EvidenceFiles'
import { Button, Card, ConfirmDialog, Tabs } from './ui'
import { checkStitchSource, STITCH_SOURCE_LIMIT, stitchPreview, stitchStarter, type StitchSource } from '../lib/StitchPractice'

type EditorTab = 'editor' | 'preview' | 'files'

export function StitchPracticeEditor({ challenge, version, locked, source, onSave }: {
  challenge: string
  version: number
  locked: boolean
  source?: StitchSource
  onSave: (value: StitchSource) => void
}) {
  const [tab, setTab] = useState<EditorTab>('editor')
  const [file, setFile] = useState<'html' | 'css'>('html')
  const starter = stitchStarter(challenge)
  const [code, setCode] = useState(source ?? starter)
  const currentCode = useRef(code)
  currentCode.current = code
  const [saved, setSaved] = useState(source ?? starter)
  const [confirm, setConfirm] = useState(false)
  const [message, setMessage] = useState('')
  const [fileNotice, setFileNotice] = useState('')
  const [checks, setChecks] = useState<ReturnType<typeof checkStitchSource> | null>(null)
  const editorId = useId()
  const dirty = code.html !== saved.html || code.css !== saved.css
  function save(data: StitchSource) {
    onSave(data)
    setSaved(data)
    setMessage('Draft saved locally.')
  }
  function display(next: EditorTab) { setTab(next); setMessage(''); setFileNotice('') }
  async function importSource(upload: File) {
    const match = /\.(html?|css)$/i.exec(upload.name)
    if (!match || upload.size > STITCH_SOURCE_LIMIT * 4) {
      setFileNotice('Choose an HTML or CSS text file up to 48,000 bytes.')
      return
    }
    try {
      const contents = await upload.text()
      if (contents.length > STITCH_SOURCE_LIMIT || contents.includes('\0')) {
        setFileNotice('This file is not readable text or exceeds 12,000 characters.')
        return
      }
      const field = match[1].toLowerCase() === 'css' ? 'css' : 'html'
      const next = { ...currentCode.current, [field]: contents }
      setCode(next)
      save(next)
      setChecks(null)
      setFile(field)
      setFileNotice(`Imported ${field.toUpperCase()} into this draft. Nothing was uploaded.`)
    } catch { setFileNotice('This browser could not read the file.') }
  }

  return <Card className="sp-editor" as="section">
    <div className="sp-panel-label"><Code2 size={17} aria-hidden /><h2>Workspace</h2><span className="sp-status">{locked ? 'Read-only' : dirty ? 'Draft changes' : 'Local draft'}</span></div>
    <Tabs idPrefix="practice-editor" value={tab} onChange={display} tabs={[
      { value: 'editor', label: 'Code Editor' }, { value: 'preview', label: 'Live Preview' }, { value: 'files', label: 'Local Files' },
    ]} />
    <div id="practice-editor-panel" role="tabpanel" aria-labelledby={`practice-editor-tab-${tab}`}>
      {tab === 'editor' && <>
        <div className="sp-editor-files" aria-label="Source file">
          {(['html', 'css'] as const).map(extension => <button type="button" key={extension} aria-pressed={file === extension}
            onClick={() => setFile(extension)}><FileText size={14} aria-hidden /> {extension === 'html' ? 'index.html' : 'styles.css'}</button>)}
        </div>
        <label className="sr-only" htmlFor={editorId}>{file === 'html' ? 'HTML code' : 'CSS code'}</label>
        <textarea id={editorId} className="sp-source-input" value={code[file]} onChange={event => { const value = event.target.value; const next = { ...code, [file]: value }; setCode(next); onSave(next); setMessage(''); setChecks(null) }}
          spellCheck={false} autoCapitalize="off" autoCorrect="off" readOnly={locked} maxLength={STITCH_SOURCE_LIMIT}
          placeholder={file === 'html' ? '<main>\n  <!-- Start building here -->\n</main>' : '/* Add styles for your project */'} />
      </>}
      {tab === 'preview' && <div className="sp-editor-body">
        <p className="sp-caption"><Monitor size={15} aria-hidden /> Static preview runs HTML and CSS only. Scripts, forms and network requests are disabled.</p>
        <iframe title="Local HTML and CSS preview" className="sp-preview" sandbox="" referrerPolicy="no-referrer" srcDoc={stitchPreview(code)} />
      </div>}
      {tab === 'files' && <div className="sp-editor-body">
        {!locked && <div className="mb-4">
          <label className="block text-sm">Import an HTML or CSS file
            <input type="file" accept=".html,.htm,.css,text/html,text/css" className="mt-2 block w-full min-w-0 max-w-full text-sm"
              onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void importSource(file) }} />
          </label>
          <p className="mt-1 sp-caption">Replaces the matching draft file. JavaScript is not imported or run.</p>
          {fileNotice && <p role="status" className="mt-2 text-sm">{fileNotice}</p>}
        </div>}
        <p className="sp-caption">Screenshots and PDFs stay on this device, linked to this attempt.</p>
        <EvidenceFiles key={`${challenge}:${version}`} challenge={challenge} version={version} editable={!locked} />
      </div>}
    </div>
    {!locked && <div className="sp-editor-actions">
      <Button variant="ghost" size="sm" onClick={() => setConfirm(true)} disabled={code.html === starter.html && code.css === starter.css}><RotateCcw size={15} aria-hidden /> Reset</Button>
      <Button size="sm" onClick={() => save(code)} disabled={!dirty}><Save size={15} aria-hidden /> Save draft</Button>
      <Button size="sm" onClick={() => setChecks(checkStitchSource(code, challenge))}><CircleCheck size={15} aria-hidden /> Check work</Button>
      <span role="status" className="sp-caption">{message || 'Saves as you type.'}</span>
    </div>}
    {checks && <div className="sp-editor-body border-t border-ink-line" role="status">
      <p className="mb-2 text-sm font-medium">Local HTML checks · {checks.filter(check => check.passed).length}/{checks.length} passed</p>
      <ul className="space-y-1 text-sm text-text-2">{checks.map(check => <li key={check.label}>
        <span className={check.passed ? 'text-ok' : 'text-warn'}>{check.passed ? 'Pass' : 'Review'}</span> · {check.label}
      </li>)}</ul>
      <p className="mt-2 sp-caption">These are static markup checks. Test Escape and focus in a browser where your JavaScript runs.</p>
    </div>}
    <ConfirmDialog open={confirm} title="Reset workspace to starter code?" confirmLabel="Confirm reset" danger
      body="This resets only the current HTML and CSS draft. Submitted attempts and attached files are not changed."
      onCancel={() => setConfirm(false)} onConfirm={() => { setCode(starter); save(starter); setChecks(null); setConfirm(false) }} />
  </Card>
}
