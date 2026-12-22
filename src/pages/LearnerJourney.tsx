import { useState } from 'react'
import { ArrowRight, Check, Lock, Target } from 'lucide-react'
import { isAvailableChallenge } from '../lib/freePaths'
import { useApp } from '../store/AppStore'
import { getChallenge } from '../data'
import { Button, ButtonLink, Card, PageHeader } from '../components/ui'
import { goals, interests, JOURNEY_KEY, journeyDestination, journeyTracks, nextJourneyProject, readJourney, recommendProject, scoreAnswers, type Journey, type JourneyTrack } from '../lib/learnerJourney'

const tracks: JourneyTrack[] = ['web','communication','design']
const days = ['Choose a skill', 'Level check', 'Goal and interest']

function readSaved() {
  try { return readJourney(localStorage.getItem(JOURNEY_KEY)) } catch { return null }
}

export default function LearnerJourney() {
  const { state, statusOf, startChallenge, toggleStep } = useApp()
  const [saved, setSaved] = useState(readSaved)
  const [editing, setEditing] = useState(false)
  const [stage, setStage] = useState(0)
  const [track, setTrack] = useState<JourneyTrack>(saved?.track ?? 'web')
  const [answers, setAnswers] = useState<number[]>(saved?.answers ?? [])
  const [index, setIndex] = useState(0)
  const [goal, setGoal] = useState(saved?.goal ?? '')
  const [interest, setInterest] = useState(saved?.interest ?? '')
  const [message, setMessage] = useState('')
  const selection = journeyTracks[track]
  const question = selection.questions[index]

  function persist(next: Journey) {
    try {
      localStorage.setItem(JOURNEY_KEY, JSON.stringify(next))
      setMessage('')
    } catch {
      setMessage('Your plan could not be saved to this browser. You can use this plan for this visit.')
    }
    setSaved(next)
    setEditing(false)
  }

  if (saved && !editing) {
    const project = getChallenge(saved.project)
    if (!project) return <PageHeader title="Learning path unavailable" subtitle="Open the challenge library to continue your existing work." />
    const status = statusOf(project.id)
    const progress = state.progress[project.id]
    const comingSoon = status === 'not_started' && !isAvailableChallenge(project.id)
    const done = project.steps.filter(step => progress?.stepsDone.includes(step.id)).length
    const nextTask = project.steps.find(s => !progress?.stepsDone.includes(s.id))
    const next = nextJourneyProject(saved, status)
    const upcoming = next && getChallenge(next)
    const destination = journeyDestination(project.id, status)
    return <>
      <PageHeader title="Your learning path" subtitle={saved.goal + ' · ' + saved.interest} />
      {message && <p role="status" className="mb-3 text-sm text-text-2">{message}</p>}
      <div className="max-w-3xl space-y-4">
        <Card as="section" className="space-y-3 p-5">
          <p className="text-sm text-accent">{journeyTracks[saved.track].label} · {project.level}</p>
          <h2 className="text-xl">{project.title}</h2>
          <p className="text-sm text-text-2">{project.objective}</p>
          {comingSoon ? <p className="text-sm text-text-2">Coming Soon. Choose an active path below or recover an existing cloud draft.</p> : <ButtonLink to={destination.to} variant="primary" onClick={event => { if (status === 'not_started' && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) startChallenge(project.id) }}>{destination.label}<ArrowRight size={15} aria-hidden /></ButtonLink>}
          {comingSoon && <ButtonLink to={destination.to}>Recover a saved cloud draft</ButtonLink>}
        </Card>
        <Card as="section" className="space-y-3 p-5">
          <h2 className="text-base">Today’s small task</h2>
          <p className="text-sm text-text-2">{done} of {project.steps.length} steps checked. Work at your own pace.</p>
          <progress aria-label="Project steps checked" max={project.steps.length} value={done} className="h-2 w-full accent-emerald-400" />
          {status === 'in_progress' || status === 'revision' ? (nextTask ? <>
            <h3 className="text-sm font-semibold">{nextTask.title}</h3>
            <p className="text-sm text-text-2">{nextTask.detail}</p>
            <Button type="button" onClick={() => toggleStep(project.id, nextTask.id)}>Mark step done</Button>
          </> : <ButtonLink to={'/submit/' + project.id} variant="primary">Submit proof for review</ButtonLink>)
            : <p className="text-sm text-text-2">{status === 'not_started' ? (comingSoon ? 'This project is not accepting new starts yet.' : 'Start your project to work through the first step.') : status === 'submitted' ? 'Your proof is ready for feedback.' : 'Your finished work is in your portfolio.'}</p>}
        </Card>
        <Card as="section" className="space-y-3 p-5">
          <h2 className="text-base">Build, prove, improve</h2>
          <ol className="space-y-2 text-sm text-text-2">
            <li>1. Open the workspace for project steps and hints. Ask the AI Mentor only when you need help.</li>
            <li>2. Submit a link or supporting evidence. Screenshots and attached files stay in this browser.</li>
            <li>3. Review the rubric score. Request optional AI feedback when available, then revise or mark complete.</li>
            <li>4. Completed work appears in your portfolio. It is not published automatically.</li>
          </ol>
          <ButtonLink to="/portfolio" size="sm">Open portfolio</ButtonLink>
        </Card>
        <Card as="section" className="space-y-3 p-5">
          <h2 className="text-base">Next project</h2>
          {upcoming ? <>
            <p className="flex items-center gap-2 text-sm"><Check aria-hidden size={16} />Unblocked: {upcoming.title} · {upcoming.level}</p>
            <Button type="button" onClick={() => persist({ ...saved, project: upcoming.id })}>Open next project</Button>
          </> : status === 'completed'
            ? <p className="text-sm text-text-2">You finished this path. Choose another skill when you’re ready.</p>
            : <p className="flex items-center gap-2 text-sm text-text-2"><Lock aria-hidden size={16} />Finish and mark this project complete to continue.</p>}
        </Card>
        <Button type="button" variant="ghost" onClick={() => { setStage(0); setIndex(0); if (!tracks.includes(track)) { setTrack('web'); setAnswers([]) }; setEditing(true) }}>Change learning path</Button>
      </div>
    </>
  }

  return <>
    <PageHeader title="Build your first project" subtitle="Choose one skill and get one practical project, broken into small steps." />
    <div className="max-w-2xl space-y-4">
      <ol aria-label="Setup progress" className="flex flex-wrap gap-2">
        {days.map((name, i) => <li key={name} aria-current={i === stage ? 'step' : undefined} className={'rounded-full border border-ink-line px-3 py-1 text-xs ' + (i === stage ? 'text-accent' : 'text-text-2')}>{i + 1}. {name}</li>)}
      </ol>
      <Card as="section" className="space-y-4 p-5 sm:p-7">
        {stage === 0 && <>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-lg font-semibold">Choose a skill</legend>
            {tracks.map(key => <label key={key} className="flex min-h-11 items-center gap-3 rounded-control border border-ink-line px-3 text-sm">
              <input type="radio" name="track" checked={track === key} onChange={() => { setTrack(key); setAnswers([]); setIndex(0) }} />{journeyTracks[key].label} · Free
            </label>)}
          </fieldset>
          <p className="text-sm text-text-2">Data Analysis, Applied AI and other skills are Coming Soon. Your learning path and project progress are saved in this browser.</p>
          <Button variant="primary" onClick={() => setStage(1)}>Start level check</Button>
        </>}
        {stage === 1 && <>
          <p className="text-sm text-text-2" aria-live="polite">Question {index + 1} of {selection.questions.length}</p>
          <fieldset key={index} className="space-y-2">
            <legend className="mb-2 text-lg font-semibold">{question.text}</legend>
            {question.choices.map((answer, i) => <label key={answer} className="flex min-h-11 items-center gap-3 rounded-control border border-ink-line px-3 text-sm">
              <input type="radio" name="choice" checked={answers[index] === i} onChange={() => setAnswers(prev => { const next = [...prev]; next[index] = i; return next })} />{answer}
            </label>)}
          </fieldset>
          <p className="text-sm text-text-2">This is a starting-point check, not a qualification.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => index > 0 ? setIndex(index - 1) : setStage(0)}>Back</Button>
            <Button variant="primary" disabled={answers[index] === undefined} onClick={() => index === selection.questions.length - 1 ? setStage(2) : setIndex(index + 1)}>{index === selection.questions.length - 1 ? 'Finish level check' : 'Next question'}</Button>
          </div>
        </>}
        {stage === 2 && <>
          <h2 className="flex items-center gap-2 text-lg"><Target aria-hidden size={18} />Set your goal and interest</h2>
          <p className="text-sm text-text-2">Level check: {scoreAnswers(selection.questions, answers)}/{selection.questions.length}. Your result helps pick a starting project.</p>
          <label className="block text-sm">Your goal
            <select className="mt-1 block min-h-11 w-full rounded-control border border-ink-line bg-ink-deep px-2" value={goal} onChange={e => setGoal(e.target.value)}>
              <option value="">Choose a goal</option>{goals.map(x => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label className="block text-sm">Your interest
            <select className="mt-1 block min-h-11 w-full rounded-control border border-ink-line bg-ink-deep px-2" value={interest} onChange={e => setInterest(e.target.value)}>
              <option value="">Choose an interest</option>{interests.map(x => <option key={x}>{x}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setStage(1)}>Back</Button>
            <Button variant="primary" disabled={!goal || !interest} onClick={() => persist({ track, answers, goal, interest, project: recommendProject(track, answers) })}>Get my project</Button>
          </div>
        </>}
      </Card>
      {editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Keep my current path</Button>}
    </div>
  </>
}
