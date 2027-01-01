import { breadcrumbs, getSeoPage, publicPages, shareImage } from '../lib/publicSeo'
import { challenges } from '../data'
import { isAvailableChallenge } from '../lib/freePaths'

export function PublicPageContent({ path, breadcrumb = true }: { path: string; breadcrumb?: boolean }) {
  const page = getSeoPage(path)
  if (!page) return null
  return <div className="seo-content">
    {breadcrumb && path !== '/' && <nav aria-label="Breadcrumb"><ol>{breadcrumbs(page).map((c, i, all) =>
      <li key={c.path}>{i === all.length - 1 ? <span aria-current="page">{c.name}</span> : <a href={c.path}>{c.name}</a>}</li>)}</ol></nav>}
    {page.datePublished && <p>By DELETUTO · Published <time dateTime={page.datePublished}>{page.datePublished}</time> · Updated <time dateTime={page.lastmod}>{page.lastmod}</time></p>}
    <p>{page.intro}</p>
    {page.imageAlt && <figure><img src={new URL(shareImage(path)).pathname} width="1200" height="630" alt={page.imageAlt} /></figure>}
    {(path === '/' || path === '/web-pilot') && <figure><img src="/media/web-pilot-workspace.webp" width="1440" height="1000" loading="lazy" decoding="async" alt="Web Pilot semantic page task showing HTML and CSS inputs beside the requirement checklist" /><figcaption>Example of the Web Pilot requirements checklist. The new editor also offers an isolated static HTML/CSS preview.</figcaption></figure>}
    {page.sections.map(section => <section key={section.heading}><h2>{section.heading}</h2>
      {section.paragraphs.map(p => <p key={p}>{p}</p>)}</section>)}
    {!!page.faqs.length && <section aria-label="Frequently asked questions"><h2>Frequently asked questions</h2>
      {page.faqs.map(f => <details key={f.question}><summary>{f.question}</summary><p>{f.answer}</p></details>)}</section>}
    {path === '/compare/frontend-mentor' && <p><a href="https://www.frontendmentor.io/">Visit Frontend Mentor for current challenge details</a></p>}
    {path === '/compare/freecodecamp' && <p><a href="https://www.freecodecamp.org/learn/">Visit freeCodeCamp for the current curriculum</a></p>}
    {!!page.related.length && <nav aria-label="Related learning resources"><h2>Keep practising</h2><ul>{page.related.map(href =>
      <li key={href}><a href={href}>{publicPages.find(p => p.path === href)?.linkLabel ?? (({ '/about': 'About DELETUTO', '/pricing': 'Pricing' } as Record<string, string>)[href] || href)}</a></li>)}</ul></nav>}
  </div>
}

export function PublicChallengeBrief({ id }: { id: string }) {
  const c = challenges.find(c => c.id === id && isAvailableChallenge(c.id))
  if (!c) return null
  return <div className="seo-content">
    <p>{c.level} · About {c.estimatedMinutes} minutes</p>
    <section><h2>Context</h2><p>{c.context}</p><h2>Objective</h2><p>{c.objective}</p></section>
    <section><h2>Steps</h2><ol>{c.steps.map(s => <li key={s.id}><h3>{s.title}</h3><p>{s.detail}</p></li>)}</ol></section>
    <section><h2>Deliverables</h2><ul>{c.deliverables.map(d => <li key={d.id}><strong>{d.label}</strong><p>{d.detail}</p></li>)}</ul></section>
    <section><h2>Rubric</h2><p>Scored 0 to 4 per criterion. Pass needs 70% overall and at least 2 on every criterion. Self-assessment is practice, not certification.</p>
      <ul>{c.criteria.map(r => <li key={r.id}><strong>{r.label} ({r.weight}%)</strong><p>{r.description}</p></li>)}</ul></section>
    <section><h2>What you will need</h2><ul>{c.tools.map(t => <li key={t}>{t}</li>)}</ul></section>
    <a href={'/workspace/' + c.id}>Start this challenge</a>
  </div>
}

export function PublicChallengeCatalog() {
  return <ul className="seo-content">{challenges.filter(c => isAvailableChallenge(c.id)).map(c =>
    <li key={c.id}><h2><a href={'/challenges/' + c.id}>{c.title}</a></h2><p>{c.objective}</p><p>{c.level} · About {c.estimatedMinutes} minutes</p></li>)}</ul>
}
