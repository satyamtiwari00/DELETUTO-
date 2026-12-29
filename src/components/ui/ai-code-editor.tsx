import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Code2, FileCode2, Monitor, Smartphone, PanelLeft, WrapText, Download, Terminal, Search } from 'lucide-react'
import { basicSetup } from 'codemirror'
import { Annotation, EditorState } from '@codemirror/state'
import { syntaxHighlighting } from '@codemirror/language'
import { oneDarkHighlightStyle } from '@codemirror/theme-one-dark'
import { EditorView } from '@codemirror/view'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { stitchPreview, type StitchSource } from '../../lib/StitchPractice'
import './ai-code-editor.css'

type SourceFile = keyof StitchSource
type Mode = 'editor' | 'preview' | 'split'
const editorTheme = EditorView.theme({
  '&': { backgroundColor: '#111114', color: '#e4e4eb', height: '100%', fontSize: '13px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-content': { fontFamily: '"JetBrains Mono Variable", "Consolas", monospace', padding: '10px 0', caretColor: '#bac3ff', minHeight: '20rem' },
  '.cm-scroller': { fontFamily: '"JetBrains Mono Variable", "Consolas", monospace', lineHeight: '1.7', overflow: 'auto' },
  '.cm-gutters': { backgroundColor: '#111114', color: '#777780', borderRight: '1px solid #27272a' },
  '.cm-activeLineGutter': { backgroundColor: '#1e2028', color: '#f5f5f5' },
  '.cm-activeLine': { backgroundColor: '#1e2028' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 9px 0 10px' },
  '.cm-cursor': { borderLeftColor: '#bac3ff' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: '#343c56 !important' },
  '.cm-tooltip': { backgroundColor: '#1c1c1f', color: '#f5f5f5', border: '1px solid #3f3f46' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: '#343c56', color: '#f5f5f5' },
  // CodeMirror's default highlight rules carry these accessible dark-theme colors.
  '.tok-keyword': {color: '#c4a7e7'}, '.tok-string': {color: '#a6da95'}, '.tok-comment': {color: '#9696a3'}
}, { dark: true })

function CodeSurface({ file, value, limit, locked, onChange, wrap, active, onPosition }: {
  file: SourceFile; value: string; limit: number; locked: boolean; onChange: (value: string) => void; wrap: boolean; active: boolean;
  onPosition: (position: { line: number; column: number }) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const callbacks = useRef({ onChange, onPosition })
  callbacks.current = { onChange, onPosition }
  const latest = useRef(value)
  latest.current = value
  // Recreate only when switching files/preferences, not on every keystroke.
  useEffect(() => {
    if (!host.current) return
    const editor = new EditorView({ parent: host.current, state: EditorState.create({
      doc: latest.current,
      extensions: [
        basicSetup, editorTheme, syntaxHighlighting(oneDarkHighlightStyle), file === 'html' ? html() : css(),
        ...(wrap ? [EditorView.lineWrapping] : []),
        EditorState.readOnly.of(locked), EditorView.editable.of(!locked),
        EditorView.contentAttributes.of({ 'aria-label': file === 'html' ? 'HTML code' : 'CSS code', 'aria-multiline': 'true', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        EditorState.changeFilter.of(transaction => transaction.newDoc.length <= limit),
        EditorView.updateListener.of(update => {
          if (update.docChanged && !update.transactions.some(t => t.annotation(externalChange))) callbacks.current.onChange(update.state.doc.toString())
          if (update.docChanged || update.selectionSet) {
            const position = update.state.selection.main.head
            const line = update.state.doc.lineAt(position)
            callbacks.current.onPosition({ line: line.number, column: position - line.from + 1 })
          }
        }),
      ],
    }) })
    view.current = editor
    return () => { editor.destroy(); view.current = null }
  }, [file, limit, locked, wrap])
  useEffect(() => {
    const editor = view.current
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value }, annotations: externalChange.of(true) })
    }
  }, [value])
  useEffect(() => { if (active) view.current?.requestMeasure() }, [active])
  return <div ref={host} className="code-studio-surface" hidden={!active} />
}
const externalChange = Annotation.define<boolean>()

export function AICodeEditor({ source, onChange, limit, locked = false, mode: forcedMode, initialMode = 'editor' }: {
  source: StitchSource; onChange: (patch: Partial<StitchSource>) => void; limit: number; locked?: boolean;
  mode?: Mode; initialMode?: Mode
}) {
  const [panel, setPanel] = useState<'search' | 'terminal' | null>(null)
  const [query, setQuery] = useState('')
  const [output, setOutput] = useState('Local commands: ls, cat index.html, cat styles.css, clear')
  const [ownMode, setMode] = useState<Mode>(initialMode)
  const [file, setFile] = useState<SourceFile>('html')
  const [wrap, setWrap] = useState(true)
  const [viewport, setViewport] = useState<'wide' | 'mobile'>('wide')
  const [position, setPosition] = useState({ line: 1, column: 1 })
  const id = useId()
  const mode = forcedMode ?? ownMode
  const preview = useMemo(() => mode === 'editor' ? '' : stitchPreview(source), [mode, source.html, source.css])
  function download() {
    const url = URL.createObjectURL(new Blob([source[file]], { type: 'text/plain' }))
    const link = document.createElement('a')
    link.href = url
    link.download = file === 'html' ? 'index.html' : 'styles.css'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section className="code-studio" aria-label="Coding workspace">
    <div className="code-studio-toolbar">
      <div className="code-studio-title">
        <button type="button" title="Search files" aria-label="Search files" aria-pressed={panel === 'search'} onClick={() => setPanel(panel === 'search' ? null : 'search')}><Search size={16}/></button>
        <button type="button" title="Local terminal" aria-label="Local terminal" aria-pressed={panel === 'terminal'} onClick={() => setPanel(panel === 'terminal' ? null : 'terminal')}><Terminal size={16}/></button>
        <span>Project files</span>
      </div>
      <div className="code-studio-modes" aria-label="Workspace layout">
        {!forcedMode && <>
          <button type="button" onClick={() => setMode('editor')} aria-pressed={mode === 'editor'} title="Editor" aria-label="Editor"><Code2 size={16} aria-hidden/> <span>Editor</span></button>
          <button type="button" onClick={() => setMode('split')} aria-pressed={mode === 'split'} title="Split editor and preview" aria-label="Split editor and preview"><PanelLeft size={16} aria-hidden/> <span>Split</span></button>
          <button type="button" onClick={() => setMode('preview')} aria-pressed={mode === 'preview'} title="Live preview" aria-label="Live preview"><Monitor size={16} aria-hidden/> <span>Preview</span></button>
        </>}
        <button type="button" title="Download current source file" aria-label="Download current source file" onClick={download}><Download size={16} aria-hidden/></button>
      </div>
    </div>
    {panel === 'search' && <div className="studio-tools">
      <input autoFocus type="search" aria-label="Search project files" placeholder="Search HTML and CSS" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
        if (e.key === 'Enter') e.preventDefault()
        if (e.key === 'Escape') setPanel(null)
      }}/>
      {(['html','css'] as const).map(ext => {
        const hits = source[ext].split('\n').filter(line => line.toLowerCase().includes(query.toLowerCase()))
        return <button type="button" key={ext} onClick={() => {setFile(ext);setPanel(null);if (!forcedMode) setMode('editor')}}>
          {ext === 'html' ? 'index.html' : 'styles.css'} {query && '(' + hits.length + ' lines)'}
        </button>
      })}
    </div>}
    <div className="code-studio-content" data-layout={mode}>
      <div className="code-studio-editor" hidden={mode === 'preview'}>
        <div className="code-studio-tabs" aria-label="Source file">
          {(['html','css'] as const).map(ext => <button type="button" key={ext} aria-pressed={file === ext}
            className={file === ext ? 'active' : ''} onClick={() => {setFile(ext); setPosition({line:1,column:1})}}>
            <FileCode2 size={15} aria-hidden className={'file-' + ext}/> {ext === 'html' ? 'index.html' : 'styles.css'}
          </button>)}
          <button type="button" className="code-wrap" aria-label="Wrap long lines" aria-pressed={wrap} onClick={() => setWrap(!wrap)} title="Wrap long lines"><WrapText size={16} aria-hidden/></button>
        </div>
        {(['html','css'] as const).map(ext => <CodeSurface key={ext} file={ext} value={source[ext]} limit={limit} locked={locked} wrap={wrap}
          active={mode !== 'preview' && file === ext} onChange={value => onChange({[ext]: value})} onPosition={setPosition}/>) }
        <div className="code-studio-status" aria-label="Editor information">
          <span>{locked ? 'Read-only' : 'Ln ' + position.line + ', Col ' + position.column}</span><span>{file.toUpperCase()} · UTF-8</span><span>{source[file].length}/{limit}</span>
        </div>
      </div>
      {mode !== 'editor' && <div className="code-studio-preview">
        <div className="code-studio-preview-bar">
          <span><Monitor size={15} aria-hidden/> Live preview</span>
          <div aria-label="Preview width">
            <button type="button" aria-pressed={viewport === 'wide'} aria-label="Wide preview" title="Wide preview" onClick={() => setViewport('wide')}><Monitor size={16} aria-hidden/></button>
            <button type="button" aria-pressed={viewport === 'mobile'} aria-label="390 pixel phone preview" title="390 pixel phone preview" onClick={() => setViewport('mobile')}><Smartphone size={16} aria-hidden/></button>
          </div>
        </div>
        <div className="code-studio-viewport">
          <iframe id={id} title="Local HTML and CSS preview" sandbox="" referrerPolicy="no-referrer" srcDoc={preview} style={{ width: viewport === 'mobile' ? 390 : '100%' }}/>
        </div>
        <p className="code-studio-note">HTML/CSS preview only · scripts, network, links and forms blocked. Phone mode may scroll inside the preview area on smaller devices.</p>
      </div>}
    </div>
    {panel === 'terminal' && <div className="studio-tools">
      <pre aria-live="polite">{output}</pre>
      <input autoFocus aria-label="Local command" placeholder="❯ Type help" onKeyDown={e => {
        if (e.key === 'Escape') setPanel(null)
        if (e.key !== 'Enter') return
        e.preventDefault()
        const command = e.currentTarget.value.trim()
        e.currentTarget.value = ''
        setOutput(command === 'clear' ? '' : command === 'ls' ? 'index.html   styles.css' :
          command === 'cat index.html' ? source.html : command === 'cat styles.css' ? source.css :
          'Local commands: ls, cat index.html, cat styles.css, clear')
      }}/>
    </div>}
  </section>
}
