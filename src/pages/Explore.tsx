import { PublicPageContent } from '../components/PublicPageContent'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ArrowRight, BookOpen, Layers3, Compass } from 'lucide-react'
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
  return <div className="stitch-overview stitch-learning">
    <header className="st-intro"><p className="st-eyebrow">Structured Progression</p><h1>Learning Paths</h1><p className="st-muted">Start with guided practice, then take on more independent challenges.</p></header>
    <section className="st-stack" aria-label="Practice progression"><h2>Practice progression</h2>
    <div className="st-level-list" aria-label="Practice levels">
      {[
        { tag: 'Level 1', title: 'Guided Practice', icon: BookOpen, about: 'Build your first project with steps, hints, and clear acceptance criteria.', to: '/level-1', action: 'Open guided practice' },
        { tag: 'Level 2', title: 'Independent Practice', icon: Layers3, about: 'Try intermediate challenges with a brief and a rubric. Decide your own approach before using a hint.', to: '/challenges?level=Intermediate', action: 'Browse intermediate challenges' },
        { tag: 'Level 3', title: 'Transfer Practice', icon: Compass, about: 'Explore advanced challenges that apply familiar skills to less familiar constraints.', to: '/challenges?level=Advanced', action: 'Browse advanced challenges' },
      ].map(({ tag, title, icon: Icon, about, to, action }) => <section key={tag} className="st-panel st-level-row">
        <span className="st-distinct"><Icon size={19} aria-hidden /></span><div className="st-stack"><h2>{tag} — {title}</h2><p className="st-muted">{about}</p></div>
        <div className="st-panel-footer"><Link to={to} className="st-action">{action} <ArrowRight size={15} aria-hidden /></Link></div>
      </section>)}
    </div>
    </section>
    <div className="st-intro"><h2>Explore skills</h2><p className="st-muted">Three free practical learning paths. More skills are coming soon.</p></div>
    <div className="relative mb-6 max-w-md">
      <label htmlFor="skill-search" className="sr-only">Search skills</label>
      <Search size={16} className="pointer-events-none absolute left-3 top-3 text-text-3" aria-hidden />
      <TextInput id="skill-search" value={q} onChange={e=>setQ(e.target.value)} className="pl-9" placeholder="Search learning paths"/>
    </div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Available free skills">
      {freePaths.filter(p=>matches(p.label,p.description)).map(path=><Card key={path.id} className="flex flex-col gap-3 p-5">
        <Badge tone="teal">Free learning path</Badge>
        <h2 className="text-lg">{path.label}</h2><p className="st-muted">{path.description}</p>
        <ButtonLink className="mt-auto self-start" to={path.to}>Open free path <ArrowRight size={15} aria-hidden/></ButtonLink>
      </Card>)}
    </div>
    {upcoming.some(p=>matches(p.label,p.description)) && <section className="st-stack" aria-label="Upcoming skills"><h2>More skills coming soon</h2><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {upcoming.filter(p=>matches(p.label,p.description)).map(path=><Card key={path.label} className="space-y-3 p-5">
        <Badge>Coming Soon</Badge><h2 className="text-lg">{path.label}</h2><p className="st-muted">{path.description}</p>
      </Card>)}
    </div></section>}
    {![...freePaths, ...upcoming].some(p=>matches(p.label,p.description)) && <p role="status" className="st-muted">No learning paths match your search.</p>}
    <PublicPageContent path="/explore" />
  </div>
}
