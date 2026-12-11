import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import {
  ACCEPT, SLOT_LIMIT, STORAGE_ERROR, prepareEvidence, readEvidence, writeEvidence,
  type EvidenceFile,
} from '../lib/localEvidence'
import { Button } from './ui'

function FileRow({ file, remove, busy }: { file: EvidenceFile; remove?: () => void; busy: boolean }) {
  const [preview, setPreview] = useState(false)
  const [blobUrl, setBlobUrl] = useState('')
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    if (!preview) return
    const url = URL.createObjectURL(file.blob)
    setBlobUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file.blob, preview])

  function download() {
    const href = URL.createObjectURL(file.blob)
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = file.name
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(href), 30_000)
  }
  return <li className="min-w-0 rounded-control border border-ink-line p-3">
    <p className="break-all text-sm font-medium text-text">{file.name}</p>
    <p className="text-xs text-text-3">{Math.ceil(file.blob.size / 1024)} केबी</p>
    <div className="mt-2 flex flex-wrap gap-2">
      <Button type="button" size="sm" onClick={download}>डाउनलोड करो</Button>
      {file.kind !== 'application/pdf' && <Button type="button" size="sm" aria-expanded={preview}
        onClick={() => { setPreview(v => !v); setBroken(false) }}>{preview ? 'झलक बंद करो' : 'चित्र की झलक देखो'}</Button>}
      {remove && <Button type="button" size="sm" disabled={busy} aria-label={`इस मसौदे से ${file.name} हटाओ`} onClick={remove}>मसौदे से हटाओ</Button>}
    </div>
    {preview && blobUrl && !broken && <img src={blobUrl} alt={`${file.name} की झलक`} onError={() => setBroken(true)}
      className="mt-3 max-h-64 max-w-full rounded-control object-contain" />}
    {preview && broken && <p role="status" className="mt-3 text-sm text-warn">चित्र की झलक नहीं खुली।</p>}
  </li>
}

export function EvidenceFiles({ challenge, version, editable = false, onBusy }: {
  challenge: string; version: number; editable?: boolean; onBusy?: (busy: boolean) => void
}) {
  // The parent keys this panel by challenge + version when it changes.
  const [files, setFiles] = useState<EvidenceFile[] | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const working = useRef(false)
  const heading = useId()
  const input = useId()
  useEffect(() => {
    let active = true
    readEvidence(challenge, version).then(value => { if (active) setFiles(value) },
      () => { if (active) setError(STORAGE_ERROR) })
    return () => { active = false }
  }, [challenge, version])

  async function change(makeFiles: () => Promise<EvidenceFile[]>, success: string) {
    if (!editable || !files || working.current) return
    setBusy(true); working.current = true; onBusy?.(true); setError(''); setMessage('')
    try {
      const next = await makeFiles()
      await writeEvidence(challenge, version, next)
      setFiles(next)
      setMessage(success)
    } catch (e) {
      setError(e instanceof Error && e.name === 'Error' ? e.message : STORAGE_ERROR)
    } finally {
      working.current = false; setBusy(false); onBusy?.(false)
    }
  }
  function add(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (!selected.length || !files) return
    void change(async () => {
      if (selected.length + files.length > SLOT_LIMIT) throw new Error('एक बार के काम में अधिकतम तीन फ़ाइलें जोड़ सकते हो।')
      return [...files, ...await Promise.all(selected.map(prepareEvidence))]
    }, 'प्रमाण इसी ब्राउज़र में सहेजा गया।')
  }
  return <section aria-labelledby={heading} lang="hi" className="mt-4 space-y-3">
    <h3 id={heading} className="text-base font-medium text-text">काम की प्रमाण फ़ाइलें</h3>
    <p className="text-sm leading-6 text-text-3">फ़ाइलें इसी ब्राउज़र में रहेंगी। दूलूप इन्हें एआई या किसी सर्वर को नहीं भेजता और इनकी सामग्री देखकर अंक नहीं देता।</p>
    {editable && <div className="space-y-2">
      <label htmlFor={input} className="block text-sm font-medium text-text">स्क्रीनशॉट या पीडीएफ़ जोड़ो</label>
      <p id={`${input}-help`} className="text-xs leading-5 text-text-3">अधिकतम तीन फ़ाइलें, हर फ़ाइल ४ एमबी तक। पीएनजी, जेपीईजी, वेबपी और पीडीएफ़। हटाने से पुराने जमा किए गए संस्करण नहीं बदलते।</p>
      <input id={input} type="file" multiple accept={ACCEPT} disabled={busy || !files} onChange={add}
        aria-describedby={`${input}-help`} className="block w-full max-w-full text-sm text-text-2 file:mr-2 file:rounded-control file:border file:border-ink-line file:bg-ink-raised file:px-2 file:py-2 file:text-text" />
    </div>}
    {!files && !error && <p role="status" className="text-sm text-text-3">फ़ाइलें खोज रहे हैं…</p>}
    {busy && <p role="status" className="text-sm text-text-3">बदलाव सहेज रहे हैं…</p>}
    {message && <p role="status" className="text-sm text-teal">{message}</p>}
    {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    {files && files.length === 0 && <p className="text-sm text-text-3">इस संस्करण में कोई फ़ाइल नहीं है।</p>}
    {files && files.length > 0 && <ul className="space-y-2">{files.map(file =>
      <FileRow key={file.id} file={file} busy={busy} remove={editable ? () => void change(
        async () => files.filter(x => x.id !== file.id), 'फ़ाइल इस मसौदे से हटा दी गई।',
      ) : undefined} />)}</ul>}
  </section>
}
