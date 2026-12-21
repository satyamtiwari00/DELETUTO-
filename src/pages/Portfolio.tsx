import { getChallenge, getSubskill } from '../data'
import { useApp } from '../store/AppStore'
import { latestResult } from '../lib/progress'
import { formatDate } from '../lib/utils'
import { Badge, Button, ButtonLink, Card, EmptyState, PageHeader } from '../components/ui'
import { ProofCard } from '../components/ProofCard'
import { useToast } from '../components/Toast'

export default function Portfolio() {
  const { state } = useApp()
  const toast = useToast()
  const done = Object.values(state.progress)
    .filter((p) => p.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const included = done.filter((p) => p.visibility === 'portfolio')
  const name = state.settings.displayName.trim()

  const skills = new Map<string, { label: string; count: number }>()
  included.forEach((p) => {
    const c = getChallenge(p.challengeId)!
    const label = getSubskill(c.domainId, c.subskillId)?.name ?? c.subskillId
    skills.set(c.subskillId, { label, count: (skills.get(c.subskillId)?.count ?? 0) + 1 })
  })
  const domainCount = new Set(included.map((p) => getChallenge(p.challengeId)?.domainId)).size

  function markdown() {
    const lines = [`# ${name ? `${name}'s` : 'My'} DOLOOP portfolio`, '', `${included.length} project${included.length === 1 ? '' : 's'}. Practice evaluations, not official certification.`, '']
    for (const p of included) {
      const c = getChallenge(p.challengeId)!
      const last = latestResult(p)
      lines.push(`## ${c.title}`, `${c.level} · ${getSubskill(c.domainId, c.subskillId)?.name} · completed ${p.completedAt ? formatDate(p.completedAt) : ''}`)
      if (last) {
        lines.push(`Score: ${last.result.percent}% (${last.result.kind === 'ai' ? 'AI feedback' : 'rule-based check'})`)
        if (last.submission.url) lines.push(`Project: ${last.submission.url}`)
        lines.push(`AI use: ${last.submission.aiUse.used ? `${last.submission.aiUse.tools}. ${last.submission.aiUse.how}` : 'none'}`, '', last.submission.explanation)
      }
      lines.push('')
    }
    return lines.join('\n')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown())
      toast('Portfolio summary copied')
    } catch {
      toast('Copy was blocked by the browser')
    }
  }

  return (
    <>
      <PageHeader
        title={name ? `${name}'s portfolio` : 'Portfolio'}
        subtitle="Completed projects with the evidence and feedback behind them. Evaluations are practice results, not official certification."
        actions={included.length > 0 ? <div className="no-print flex gap-2"><Button onClick={copy}>Copy summary</Button><Button onClick={() => window.print()}>Print</Button></div> : undefined}
      />

      {done.length === 0 ? (
        <EmptyState
          title="Your portfolio is empty"
          body="Complete a challenge and it appears here with its rubric result, your explanation and your evidence."
          action={<><ButtonLink to="/journey" variant="primary">Start your learning path</ButtonLink><ButtonLink to="/challenges">Browse challenges</ButtonLink><ButtonLink to="/explore">Explore skills</ButtonLink></>}
        />
      ) : (
        <>
          <section aria-label="Totals" className="mb-8 grid grid-cols-3 gap-4">
            {[['Projects', included.length], ['Skills practised', skills.size], ['Domains', domainCount]].map(([l, v]) => (
              <Card key={l} className="p-5"><p className="text-[13px] text-text-3">{l}</p><p className="tabular mt-3 text-[30px] font-medium leading-none">{v}</p></Card>
            ))}
          </section>

          {skills.size > 0 && (
            <section className="mb-8" aria-labelledby="sk">
              <h2 id="sk" className="mb-3 text-base">Skills practised</h2>
              <ul className="flex flex-wrap gap-2">{[...skills.values()].map((s) => <li key={s.label}><Badge tone="blue">{s.label}{s.count > 1 ? ` ×${s.count}` : ''}</Badge></li>)}</ul>
            </section>
          )}

          <section aria-labelledby="pr">
            <h2 id="pr" className="mb-4 text-base">Projects</h2>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {done.map((p) => <li key={p.challengeId}><ProofCard challenge={getChallenge(p.challengeId)!} progress={p} /></li>)}
            </ul>
            {done.length > included.length && <p className="mt-4 text-[13px] text-text-3">{done.length - included.length} private project{done.length - included.length === 1 ? ' is' : 's are'} left out of the summary and print view.</p>}
          </section>
        </>
      )}
    </>
  )
}
