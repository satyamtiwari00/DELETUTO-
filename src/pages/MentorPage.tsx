import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import { challenges, getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { Card } from '../components/ui'
import { MentorChat } from '../components/MentorChat'
import { workspaceContext } from '../services/mentor/voice'
import { readStitchSource } from '../lib/StitchPractice'
import './StitchOverview.css'

export default function MentorPage() {
  const [params, setParams] = useSearchParams()
  const challengeId = params.get('challenge') ?? ''
  const { state } = useApp()
  const started = challenges.filter((c) => state.progress[c.id])
  const challenge = getChallenge(challengeId)
  const key = challenge?.id ?? 'general'
  const progress = challenge && state.progress[challenge.id]

  return <section className="stitch-overview stitch-mentor mx-auto max-w-5xl" aria-labelledby="mentor-title">
    <header className="st-mentor-heading flex flex-wrap items-end justify-between gap-4">
      <div>
        {challenge && <Link to={progress ? `/workspace/${challenge.id}` : `/challenges/${challenge.id}`} className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm text-text-2 hover:text-text">
          <ArrowLeft size={16} aria-hidden /> Back to {progress ? 'workspace' : 'challenge'}
        </Link>}
        <h1 id="mentor-title" className="sr-only"> AI Mentor</h1>
        {challenge && <p className="mt-1 text-sm text-text-2">{`Context: ${challenge.title}${progress ? ` · Attempt #${progress.submissions.length + (progress.status === 'submitted' || progress.status === 'completed' ? 0 : 1)}` : ''}`}</p>}
      </div>
    </header>
    <Card as="section" className="st-mentor-chat" aria-label="Mentor chat"><MentorChat key={key} chatKey={key} challenge={challenge} workspace={challenge ? workspaceContext(challenge.title, readStitchSource(progress?.draft?.practiceSource)) : undefined} tall>
      <div className="mentor-mode-control">
        <label htmlFor="ctx" className="sr-only">Talking about</label>
        <select id="ctx" value={challenge?.id ?? ''} onChange={(e) => setParams(e.target.value ? { challenge: e.target.value } : {}, { replace: true })}>
          <option value="">General</option>
          {started.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          {challenge && !progress && <option value={challenge.id}>{challenge.title}</option>}
        </select><ChevronDown size={13} aria-hidden />
      </div>
    </MentorChat></Card>
  </section>
}
