import { ArrowRight, Check, Clock } from 'lucide-react'
import { getChallenge } from '../data'
import { guidedDestination, guidedTracks } from '../lib/guided'
import { TRIAGE_CHALLENGE_ID } from '../lib/triageLab'
import { useApp } from '../store/AppStore'
import { StatusBadge } from '../components/StatusBadge'
import { Badge, ButtonLink, Card, PageHeader } from '../components/ui'

export default function Guided() {
  const { statusOf } = useApp()
  const completed = guidedTracks.some(({ id }) => statusOf(id) === 'completed')

  return (
    <>
      <PageHeader title="Level 1 · Guided" subtitle="Go from a blank page to a project you can show." />
      <Card as="section" className="mb-8 border-[rgba(107,149,255,0.4)] p-5 sm:p-7">
        <Badge tone={completed ? 'teal' : 'blue'}>{completed ? 'Level 1 complete' : 'Goal: finish one project'}</Badge>
        <h2 className="mb-2 mt-4 text-2xl">Build something. Keep the proof.</h2>
        <p className="max-w-2xl text-sm leading-6 text-text-2">
          Choose any one project below. Follow its steps, use a hint if you get stuck, then submit your work
          and describe how you tested it. Review the feedback, revise if needed and save the result to your portfolio.
        </p>
        <ol className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
          {['Build with steps and hints', 'Submit, review and improve', 'Save your proof'].map((step, i) => (
            <li className="rounded-control border border-ink-line p-3 text-text-2" key={step}>
              <span className="mr-2 font-mono text-text-3">{i + 1}.</span>{step}
            </li>
          ))}
        </ol>
        <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-text-3">
          <Check size={15} className="mt-0.5 shrink-0" aria-hidden />
          No live AI mentor or DOLOOP account required. Your progress and portfolio are saved in this browser. Feedback is practice, not certification.
        </p>
      </Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg">Choose your first project</h2><ButtonLink to="/data-path" size="sm">Explore the data practice path <ArrowRight size={14} aria-hidden /></ButtonLink></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {guidedTracks.map(({ id, name, outcome }) => {
          const challenge = getChallenge(id)
          if (!challenge) return null
          const status = statusOf(id)
          const next = guidedDestination(id, status)
          return (
            <Card as="section" key={id} className="flex flex-col p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge>{name}</Badge>
                <StatusBadge status={status} />
              </div>
              <h3 className="mt-4 text-lg">{challenge.title}</h3>
              <p className="mb-5 mt-2 flex-1 text-sm leading-6 text-text-2">{outcome}</p>
              {id === TRIAGE_CHALLENGE_ID && <p className="mb-4 text-sm leading-6 text-teal">Test six realistic messages, fix mistakes, and compare against your first attempt.</p>}
              <p className="mb-4 flex items-center gap-2 text-xs text-text-3"><Clock size={14} aria-hidden /> About {challenge.estimatedMinutes} min</p>
              <ButtonLink to={next.to} variant={status === 'not_started' ? 'secondary' : 'primary'} className="self-start">
                {next.label} <ArrowRight size={14} aria-hidden />
              </ButtonLink>
            </Card>
          )
        })}
      </div>
    </>
  )
}
