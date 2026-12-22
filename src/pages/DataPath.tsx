import { ArrowRight, ChartNoAxesColumn } from 'lucide-react'
import { getChallenge } from '../data'
import { guidedDestination } from '../lib/guided'
import { dataPath } from '../lib/dataPractice'
import { StatusBadge } from '../components/StatusBadge'
import { Badge, ButtonLink, Card, PageHeader } from '../components/ui'
import { useApp } from '../store/AppStore'

export default function DataPath() {
  const { statusOf } = useApp()
  const saved = dataPath.filter(step => statusOf(step.id) !== 'not_started')
  const next = saved.find(step => statusOf(step.id) !== 'completed')

  return <>
    <PageHeader title="Data practice path" subtitle="Coming Soon · Existing saved work stays available." />
    <p className="mb-5 flex items-center gap-2 text-sm text-text-2"><ChartNoAxesColumn size={17} className="shrink-0 text-accent" aria-hidden /> New Data Analysis projects are not open yet.</p>
    <ButtonLink to="/explore" className="mb-5">View free learning paths</ButtonLink>
    <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {saved.map((step, index) => {
        const challenge = getChallenge(step.id)
        if (!challenge) return null
        const status = statusOf(step.id)
        const destination = guidedDestination(step.id, status)
        const recommended = next?.id === step.id
        return <li key={step.id}>
          <Card as="article" className="flex h-full flex-col p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone={recommended ? 'teal' : 'neutral'}>{index + 1} · {step.mode}</Badge>
              <StatusBadge status={status} />
            </div>
            <h2 className="mt-4 text-lg">{challenge.title}</h2>
            <p className="mt-2 text-sm font-medium text-text">{step.label}</p>
            <p className="mt-1 flex-1 text-sm leading-6 text-text-2">{step.description}</p>
            <ButtonLink className="mt-5 self-start" to={destination.to} variant={recommended ? 'primary' : 'secondary'}>
              {destination.label}<ArrowRight size={15} aria-hidden />
            </ButtonLink>
          </Card>
        </li>
      })}
    </ol>
    <p className="mt-5 text-sm text-text-3">{next ? 'Recommended: ' + next.mode + ' practice' : 'No unfinished saved data projects.'}</p>
  </>
}
