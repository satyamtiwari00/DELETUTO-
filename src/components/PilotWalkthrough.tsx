import { useState, type FormEvent } from 'react'
import { Button, ButtonLink, Card, TextInput } from './ui'
import { assessPilot, emptyInput, webTasks } from '../lib/webPilot'

const starter = '<main>\n  <h1>Community garden</h1>\n</main>'
const task = webTasks[0]

export default function PilotWalkthrough() {
  const [step, setStep] = useState<'start' | 'revise' | 'done'>('start')
  const [sentence, setSentence] = useState('')
  const [notice, setNotice] = useState('')
  const [scores, setScores] = useState({ first: 0, revised: 0 })
  const [revisedCode, setRevisedCode] = useState('')

  function checkSample() {
    const first = assessPilot(task, { ...emptyInput, html: starter })
    setScores({ first: first.score, revised: 0 })
    setStep('revise')
  }

  function revise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sentence.trim()) { setNotice('Write one sentence about what visitors can do in the garden.'); return }
    // Treat learner input only as text; never interpret it as markup.
    const paragraph = document.createElement('p')
    paragraph.textContent = sentence.trim().slice(0, 180)
    const html = starter.replace('</main>', () => `  ${paragraph.outerHTML}\n</main>`)
    const revised = assessPilot(task, { ...emptyInput, html })
    setRevisedCode(html)
    setScores(old => ({ ...old, revised: revised.score }))
    setNotice('')
    setStep('done')
  }

  return <Card as="section" className="mb-6 space-y-3 p-4 sm:p-6">
    <h2 className="text-base">Try a 1-minute walkthrough</h2>
    <p className="text-sm text-text-2">See how feedback and revision work on a sample before starting your own project. No editor needed. This does not save an attempt or upload anything.</p>
    {step === 'start' && <Button size="sm" onClick={checkSample}>Check sample code</Button>}
    {step !== 'start' && <>
      <pre className="overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink p-3 text-sm text-text-2"><code>{step === 'done' ? revisedCode : starter}</code></pre>
      <p className="text-sm text-text-2" role="status">{step === 'revise'
        ? `Sample first check: ${scores.first}/100. The heading is present. The introductory paragraph is missing.`
        : `Sample comparison: ${scores.first}/100 → ${scores.revised}/100. The paragraph now passes the structure check. This does not grade your writing or count toward pilot progress.`}</p>
    </>}
    {step === 'revise' && <form onSubmit={revise} className="space-y-3">
      <label className="block text-sm"><span className="mb-1 block">Write an introduction for the garden</span>
        <TextInput value={sentence} onChange={event => { setSentence(event.target.value); setNotice('') }} maxLength={180} />
      </label>
      {notice && <p role="alert" className="text-sm text-bad">{notice}</p>}
      <Button type="submit" size="sm">Check revised sample</Button>
    </form>}
    {step === 'done' && <div className="flex flex-wrap gap-2">
      <ButtonLink to="/web-pilot/structure" size="sm">Open the first challenge</ButtonLink>
      <Button size="sm" onClick={() => { setSentence(''); setRevisedCode(''); setStep('start') }}>Reset sample</Button>
    </div>}
  </Card>
}
