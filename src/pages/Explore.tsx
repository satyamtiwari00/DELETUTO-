import { useState } from 'react'
import { Search, ArrowRight } from 'lucide-react'
import { domains } from '../data'
import { freePaths, isAvailableDomain } from '../lib/freePaths'
import { ButtonLink, Card, TextInput, Badge } from '../components/ui'
import './StitchOverview.css'

const upcoming = [
  { label: 'Content Creation', description: 'Short-form video and storytelling' },
  ...domains.filter(d => !isAvailableDomain(d.id)).map(d => ({ label: d.name, description: d.summary })),
]
export default function Explore() {
  const [q, setQ] = useState('')
  const matches = (label: string, description: string) => (label + ' ' + description).toLowerCase().includes(q.trim().toLowerCase())
  return <div className="stitch-overview">
    <header className="st-intro"><p className="st-eyebrow">Structured Progression</p><h1>Learning Paths</h1><p className="st-muted">Three free practical learning paths. More skills are coming soon.</p></header>
    <div className="relative mb-6 max-w-md">
      <label htmlFor="skill-search" className="sr-only">Search skills</label>
      <Search size={16} className="pointer-events-none absolute left-3 top-3 text-text-3" aria-hidden />
      <TextInput id="skill-search" value={q} onChange={e=>setQ(e.target.value)} className="pl-9" placeholder="Search learning paths"/>
    </div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {freePaths.filter(p=>matches(p.label,p.description)).map(path=><Card key={path.id} className="flex flex-col gap-3 p-5">
        <Badge tone="teal">Free learning path</Badge>
        <h2 className="text-lg">{path.label}</h2><p className="st-muted">{path.description}</p>
        <ButtonLink className="mt-auto self-start" to={path.to}>Open free path <ArrowRight size={15} aria-hidden/></ButtonLink>
      </Card>)}
      {upcoming.filter(p=>matches(p.label,p.description)).map(path=><Card key={path.label} className="space-y-3 p-5">
        <Badge>Coming Soon</Badge><h2 className="text-lg">{path.label}</h2><p className="st-muted">{path.description}</p>
      </Card>)}
    </div>
    {![...freePaths, ...upcoming].some(p=>matches(p.label,p.description)) && <p role="status" className="st-muted">No learning paths match your search.</p>}
  </div>
}
