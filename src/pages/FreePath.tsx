import { PublicPageContent } from '../components/PublicPageContent'
import { useCopy } from '../components/Bulletin'
import { useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { freePaths } from '../lib/freePaths'
import { getChallenge } from '../data'
import { guidedDestination } from '../lib/guided'
import { useApp } from '../store/AppStore'
import { Badge, ButtonLink, Card, PageHeader, ProgressBar } from '../components/ui'
import { StatusBadge } from '../components/StatusBadge'

export default function FreePath() {
  const copy = useCopy()
  const { track } = useParams()
  const path = freePaths.find(p => p.id === track && p.id !== 'web')
  const { statusOf } = useApp()
  if (!path) return <><PageHeader title="Coming Soon" subtitle="This learning path is not available yet."/><ButtonLink to="/explore">View free learning paths</ButtonLink></>
  const done = path.projects.filter(id => statusOf(id) === 'completed').length
  return <>
    <PageHeader title={`Free ${path.label} Path`} subtitle={copy['path-' + path.id] || path.description} />
    <Card as="section" className="mb-5 space-y-3 p-5">
      <Badge tone="teal">Free · Practical learning</Badge>
      <p className="text-sm text-text-2">Start with a brief. Make your own attempt, reveal hints only when needed, check against clear criteria, revise, and keep your evidence. Self-assessment is practice, not certification.</p>
      {path.id === 'communication' && <p className="text-sm text-text-2">Rehearse speaking privately. Audio, delivery and accent are not automatically scored; review the script and reflection against the rubric.</p>}
      <ProgressBar label={`${done} of ${path.projects.length} tasks completed`} value={100 * done / path.projects.length} />
      <p className="text-sm text-text-2">{done} of {path.projects.length} tasks completed</p>
    </Card>
    <ol className="grid gap-3 sm:grid-cols-2">
      {path.projects.map((id, i) => {
        const task = getChallenge(id)
        if (!task) return null
        const status = statusOf(id), next = guidedDestination(id, status)
        return <li key={id}><Card className="h-full space-y-3 p-5">
          <div className="flex items-center gap-2"><Badge tone="teal">{i === path.projects.length - 1 ? 'Capstone' : `Task ${i + 1}`}</Badge><StatusBadge status={status}/></div>
          <h2 className="text-lg">{task.title}</h2><p className="text-sm text-text-2">{copy['challenge-' + task.id] || task.objective}</p>
          <ButtonLink to={next.to}>{next.label}<ArrowRight size={15} aria-hidden /></ButtonLink>
        </Card></li>
      })}
    </ol>
    <PublicPageContent path={'/free-path/' + path.id} />
  </>
}
