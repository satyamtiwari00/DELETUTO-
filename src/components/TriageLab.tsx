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
      setStatus('उदाहरण कॉपी हो गए। इन्हें अपने निर्देश के नीचे चिपकाओ।')
    } catch {
      setStatus('अपने फ़ोन पर नीचे दिए पाठ को चुनकर कॉपी करो।')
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
    setStatus('जाँच पूरी हुई। नीचे हर उदाहरण का नतीजा देखो।')
  }

  function saveEvidence() {
    if (!merged || locked) return
    onEvidence(merged)
    setStatus('जाँच का नतीजा जमा करने के मसौदे में जुड़ गया।')
  }

  return (
    <div lang="hi" className="min-w-0 space-y-6">
      <div>
        <p className="mb-2 flex items-center gap-2 text-sm text-teal"><FlaskConical size={16} aria-hidden /> अपने काम की जाँच</p>
        <h2 className="text-xl">पता करो कि तुम्हारा निर्देश कहाँ चूकता है</h2>
        <p className="mt-2 text-sm leading-6 text-text-2">पहले अपने एआई से छह काल्पनिक ग्राहक संदेश छँटवाओ। फिर जवाब यहाँ जाँचो, जहाँ गलती हुई वहाँ निर्देश बदलो, और उन्हीं उदाहरणों पर दोबारा आज़माओ।</p>
      </div>
      {!locked && <>
        <section aria-labelledby="triage-cases-heading" className="space-y-3">
          <h3 id="triage-cases-heading" className="text-base">१. अपने एआई को उदाहरण दो</h3>
          <p className="text-sm leading-6 text-text-2">
            अपने निर्देश में बताओ कि श्रेणी और प्राथमिकता कैसे चुननी हैं। इस दुकान में औपचारिक शिकायत के साथ पैसे वापस माँगे जाएँ, तो उसे तात्कालिक शिकायत मानो। अपना निर्देश और नीचे दिए उदाहरण अपनी पसंद के एआई में भेजो।
          </p>
          <TextArea id="triage-cases-text" aria-label="छह काल्पनिक उदाहरण और जवाब की बनावट" value={triagePacket} readOnly rows={6} />
          <Button onClick={copyCases}><ClipboardCopy size={15} aria-hidden /> उदाहरण कॉपी करो</Button>
        </section>
        <section aria-labelledby="triage-answer-heading" className="space-y-3">
          <h3 id="triage-answer-heading" className="text-base"><label htmlFor="triage-answer">२. एआई का जवाब यहाँ चिपकाओ</label></h3>
          <p className="text-sm leading-6 text-text-2">जवाब की सूची ही चिपकाओ। दूलूप कोई मॉडल नहीं चलाता। जाँच इसी ब्राउज़र में होती है और सिर्फ़ नतीजे सहेजे जाते हैं, पूरा जवाब नहीं। असली ग्राहक की जानकारी मत डालो।</p>
          <TextArea id="triage-answer" value={raw} maxLength={TRIAGE_INPUT_LIMIT} rows={6} aria-describedby={error ? 'triage-error' : undefined}
            aria-invalid={!!error} placeholder="अपने एआई से मिला जवाब यहाँ चिपकाओ"
            onChange={e => { setRaw(e.target.value); setError('') }} />
          {error && <p id="triage-error" role="alert" className="text-sm text-bad">{error}</p>}
          <Button variant="primary" onClick={runCheck}>{runs ? 'दोबारा जाँचो' : 'जवाब जाँचो'}</Button>
        </section>
      </>}
      {status && <p role="status" className="text-sm text-teal">{status}</p>}
      {runs && <section aria-labelledby="triage-results" className="space-y-3">
        <h3 id="triage-results" className="text-base">३. पहली और ताज़ा जाँच की तुलना</h3>
        <p className="text-sm tabular text-text-2">पहली जाँच: {first}/{count} · ताज़ा जाँच: {latest}/{count} · कोशिशें: {runs.attempts}</p>
        {runs.attempts > 1 && <p className="text-sm text-text-2">
          {delta > 0 ? `${delta} उदाहरणों की कुल बढ़त` : delta < 0 ? `${-delta} उदाहरणों की कुल गिरावट` : 'कुल नतीजा नहीं बदला।'}
        </p>}
        <ul className="grid gap-2 sm:grid-cols-2">
          {triageCases.map((c, i) => {
            const row = runs.latest[i]
            const ok = casePassed(row)
            const before = casePassed(runs.baseline[i])
            return <li key={c.id} className="rounded-card border border-ink-line p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{c.name}</span>
                <Badge tone={ok ? 'teal' : 'amber'}>{ok ? 'सही' : row.present ? 'सुधार चाहिए' : 'जवाब नहीं'}</Badge>
                {runs.attempts > 1 && ok !== before && <Badge>{ok ? 'इस बार सही' : 'इस बार चूका'}</Badge>}
              </div>
              {!ok && <>
                {row.present && <p className="mt-2 text-text-2">
                  श्रेणी: {row.categoryOk ? 'सही' : 'गलत'} · प्राथमिकता: {row.priorityOk ? 'सही' : 'गलत'}
                </p>}
                <p className="mt-2 text-text-2">अपेक्षित: {categoryName[c.category]} · {priorityName[c.priority]}</p>
                <p className="mt-2 text-text-2">{row.present ? c.hint : `निर्देश में हर पहचान के लिए एक जवाब माँगो। यहाँ ${c.id} नहीं मिला।`}</p>
              </>}
            </li>
          })}
        </ul>
        <p className="text-xs leading-5 text-text-3">ये नतीजे सिर्फ़ इन छह उदाहरणों के हैं। दूलूप यह सत्यापित नहीं करता कि जवाब किसने बनाया या निर्देश बाकी संदेशों पर भी सही चलेगा।</p>
        {!locked && <div className="flex flex-wrap items-center gap-2">
          <Button disabled={added || !merged} onClick={saveEvidence}>{added ? 'नतीजा मसौदे में जुड़ा है' : 'जाँच का नतीजा मसौदे में जोड़ो'}</Button>
          {added && <ButtonLink to={submitTo}>जमा करने का मसौदा खोलो</ButtonLink>}
          {!merged && <p className="text-xs text-warn">मसौदे में जगह कम है। अपने पुराने नोट सुरक्षित हैं। जगह बनाने के लिए जमा करने वाला पन्ना खोलो।</p>}
        </div>}
      </section>}
      {locked && !runs && <p className="text-sm text-text-2">इस काम में अभी तक कोई जाँच नहीं है।</p>}
    </div>
  )
}
