import { useCopy } from '../components/Bulletin'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, Wrench } from 'lucide-react'
import { VIDEO_CHALLENGE_ID } from '../lib/videoCheck'
import { dataPath } from '../lib/dataPractice'
import { getChallenge, getDomain, getSubskill } from '../data'
import { isAvailableChallenge } from '../lib/freePaths'
import { useApp } from '../store/AppStore'
import { formatMinutes } from '../lib/utils'
import { Badge, Button, ButtonLink, Card, ErrorState } from '../components/ui'
import { LoopStages } from '../components/LoopStages'
import { StatusBadge } from '../components/StatusBadge'
import { levelTone } from '../components/ChallengeCard'
import { DomainIcon } from '../components/domainIcons'

export default function ChallengeDetail() {
  const copy = useCopy()
  const { id } = useParams()
  const nav = useNavigate()
  const { state, startChallenge, statusOf } = useApp()
  const c = getChallenge(id)

  if (!c) {
    return <ErrorState title="Challenge not found" body="This challenge does not exist or was removed." action={<ButtonLink to="/challenges" variant="primary">Browse challenges</ButtonLink>} />
  }

  const domain = getDomain(c.domainId)
  const practiceStage = dataPath.find(stage => stage.id === c.id)
  const status = statusOf(c.id)
  const progress = state.progress[c.id]
  const comingSoon = status === 'not_started' && !isAvailableChallenge(c.id)

  const primary = () => {
    if (status === 'not_started') { startChallenge(c.id); nav(`/workspace/${c.id}`); return }
    if (status === 'submitted') return nav(`/evaluation/${c.id}`)
    if (status === 'completed') return nav(`/portfolio/${c.id}`)
    nav(`/workspace/${c.id}`)
  }
  const label = { not_started: 'Start challenge', in_progress: 'Continue in workspace', revision: 'Revise project', submitted: 'View evaluation', completed: 'View in portfolio' }[status]

  return (
    <>
      <ButtonLink to={`/explore/${c.domainId}?sub=${c.subskillId}`} variant="ghost" size="sm" className="-ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> {domain?.name}</ButtonLink>

      <header className="mb-8 flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-3xl">
          <p className="mb-3 flex items-center gap-2 text-[13px] text-text-3"><DomainIcon name={domain?.icon ?? ''} size={16} /> {domain?.name} · {getSubskill(c.domainId, c.subskillId)?.name}</p>
          <h1 className="text-[28px] leading-[1.15] sm:text-[32px]">{c.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-[13px] text-text-3">
            <Badge tone={levelTone(c.level)}>{c.level}</Badge>
            {practiceStage && <ButtonLink to="/data-path" variant="ghost" size="sm">{practiceStage.mode} · Data path</ButtonLink>}
            <span className="flex items-center gap-1"><Clock size={14} aria-hidden /> About {formatMinutes(c.estimatedMinutes)}</span>
            <StatusBadge status={status} />
          </div>
          {!!c.relatedSkills?.length && (
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Other skills used in this project">
              {c.relatedSkills.map(skill => <Badge tone="teal" key={skill.subskillId}>{skill.label}</Badge>)}
            </div>
          )}
          <div className="mt-5"><LoopStages status={status} /></div>
        </div>
        {comingSoon ? <div className="space-y-2"><Badge>Coming Soon</Badge><p className="text-sm text-text-2">This challenge is not open to new learners yet.</p><ButtonLink to={`/workspace/${c.id}`} size="sm">Recover a saved cloud draft</ButtonLink></div> : <Button variant="primary" size="lg" onClick={primary}>{label}</Button>}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6" as="section">
            <h2 className="mb-2 text-base">Context</h2>
            <p className="text-text-2">{c.context}</p>
            <h2 className="mb-2 mt-6 text-base">Objective</h2>
            <p className="text-text-2">{copy['challenge-' + c.id] || c.objective}</p>
            {c.id === VIDEO_CHALLENGE_ID && <p className="mt-3 text-sm text-text-3">The workspace can check the duration and frame shape of your video without uploading it.</p>}
          </Card>

          <Card className="p-6" as="section">
            <h2 className="mb-4 text-base">Steps</h2>
            <ol className="space-y-4">
              {c.steps.map((s, i) => (
                <li key={s.id} className="flex gap-3">
                  <span className="tabular mt-0.5 w-5 shrink-0 font-mono text-[13px] text-text-3">{i + 1}</span>
                  <div><p className="text-text">{s.title}</p><p className="text-sm text-text-2">{s.detail}</p></div>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-6" as="section">
            <h2 className="mb-4 text-base">Deliverables</h2>
            <ul className="space-y-3">
              {c.deliverables.map((d) => (
                <li key={d.id}><p className="text-text">{d.label}</p><p className="text-sm text-text-2">{d.detail}</p></li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6" as="section">
            <h2 className="mb-1 text-base">Rubric</h2>
            <p className="mb-4 text-[13px] text-text-3">Scored 0 to 4 per criterion. Pass needs 70% overall and at least 2 on every criterion.</p>
            <ul className="space-y-4">
              {c.criteria.map((r) => (
                <li key={r.id}>
                  <p className="flex justify-between gap-3 text-text"><span>{r.label}</span><span className="tabular font-mono text-[13px] text-text-3">{r.weight}%</span></p>
                  <p className="text-sm text-text-2">{r.description}</p>
                </li>
              ))}
            </ul>
          </Card>
          {c.tools.length > 0 && (
            <Card className="p-6" as="section">
              <h2 className="mb-3 flex items-center gap-2 text-base"><Wrench size={16} strokeWidth={1.5} aria-hidden /> What you will need</h2>
              <ul className="space-y-1 text-sm text-text-2">{c.tools.map((t) => <li key={t}>{t}</li>)}</ul>
            </Card>
          )}
          {progress && <p className="text-[13px] text-text-3">{c.hints.length ? `${progress.hintsRevealed} of ${c.hints.length} hints revealed` : 'No written hints'} · {progress.stepsDone.length} of {c.steps.length} steps ticked</p>}
        </div>
      </div>
    </>
  )
}
