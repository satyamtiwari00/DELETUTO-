import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, MessageSquareText } from 'lucide-react'
import { challenges, getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { Card } from '../components/ui'
import { MentorChat } from '../components/MentorChat'
import './StitchOverview.css'

export default function MentorPage() {
  const { state } = useApp()
  const [params, setParams] = useSearchParams()
  const started = challenges.filter((c) => state.progress[c.id])
  const challenge = getChallenge(params.get('challenge') ?? '')
  const key = challenge?.id ?? 'general'
  const progress = challenge && state.progress[challenge.id]

  return <section className="stitch-overview stitch-mentor mx-auto max-w-5xl" aria-labelledby="mentor-title">
    <header className="st-mentor-heading flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link to={challenge ? progress ? `/workspace/${challenge.id}` : `/challenges/${challenge.id}` : '/app'} className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm text-text-2 hover:text-text">
          <ArrowLeft size={16} aria-hidden /> Back to {challenge ? progress ? 'workspace' : 'challenge' : 'overview'}
        </Link>
        <h1 id="mentor-title" className="flex items-center gap-2.5 text-[28px] font-semibold leading-tight tracking-tight"><MessageSquareText size={25} className="text-accent" aria-hidden /> AI Mentor</h1>
        <p className="mt-1 text-sm text-text-2">{challenge ? `Context: ${challenge.title}${progress ? ` · Attempt #${progress.submissions.length + (progress.status === 'submitted' || progress.status === 'completed' ? 0 : 1)}` : ''}` : 'Get unstuck without being handed a finished answer.'}</p>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <label htmlFor="ctx" className="text-sm text-text-2">Talking about</label>
        <select id="ctx" value={challenge?.id ?? ''} onChange={(e) => setParams(e.target.value ? { challenge: e.target.value } : {}, { replace: true })} className="field min-h-11 w-auto max-w-full py-0 text-sm">
          <option value="">General question</option>
          {started.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          {challenge && !progress && <option value={challenge.id}>{challenge.title}</option>}
        </select>
      </div>
    </header>
    <Card as="section" className="st-mentor-chat" aria-label="Mentor chat"><MentorChat key={key} chatKey={key} challenge={challenge} tall /></Card>
    <details className="rounded-card border border-ink-line bg-ink-card px-4 text-sm text-text-2">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium text-text">Privacy &amp; limitations</summary>
      <p className="pb-3">Online requests send your recent messages and the active challenge brief for guidance, not your local evidence archive or attached files. The mentor cannot browse the web or run your work. Check suggestions yourself before using them.</p>
    </details>
  </section>
}
