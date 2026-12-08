import { useSearchParams } from 'react-router-dom'
import { challenges, getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { Card, PageHeader } from '../components/ui'
import { MentorChat } from '../components/MentorChat'

export default function MentorPage() {
  const { state } = useApp()
  const [params, setParams] = useSearchParams()
  const started = challenges.filter((c) => state.progress[c.id])
  const requested = params.get('challenge') ?? ''
  const challenge = getChallenge(requested)
  const key = challenge ? challenge.id : 'general'

  return (
    <>
      <PageHeader title="AI Mentor" subtitle="A mentor for your projects. It explains, guides, gives progressive hints and helps debug. It coaches rather than writing the finished work for you." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card as="section">
          <div className="flex flex-wrap items-center gap-3 border-b border-ink-line px-4 py-3">
            <label htmlFor="ctx" className="text-[13px] text-text-3">Talking about</label>
            <select id="ctx" value={challenge ? challenge.id : ''} onChange={(e) => setParams(e.target.value ? { challenge: e.target.value } : {}, { replace: true })} className="field h-8 w-auto max-w-full py-0 text-[13px]">
              <option value="">General question</option>
              {started.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              {challenge && !state.progress[challenge.id] && <option value={challenge.id}>{challenge.title}</option>}
            </select>
          </div>
          <MentorChat key={key} chatKey={key} challenge={challenge} tall />
        </Card>

        <div className="space-y-4">
          <Card className="p-5" as="section">
            <h2 className="mb-3 text-base">Modes</h2>
            <dl className="space-y-3 text-sm">
              <div><dt className="text-text">Ask anything</dt><dd className="text-text-2">Direct answers with a short example.</dd></div>
              <div><dt className="text-text">Explain simply</dt><dd className="text-text-2">Plain words and one analogy.</dd></div>
              <div><dt className="text-text">Debugging</dt><dd className="text-text-2">Asks for your code and error, then explains causes and small checks.</dd></div>
              <div><dt className="text-text">Project guidance</dt><dd className="text-text-2">The next small step toward your deliverables.</dd></div>
              <div><dt className="text-text">Hint</dt><dd className="text-text-2">Three levels: nudge, outline, partial example.</dd></div>
            </dl>
          </Card>
          <Card className="p-5" as="section">
            <h2 className="mb-3 text-base">What it cannot do</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-text-2">
              <li>It cannot browse the web, so it cannot check the latest documentation. Use official docs for recent changes.</li>
              <li>It cannot run your code or open your links.</li>
              <li>It can be wrong. Check answers against a trusted source.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
