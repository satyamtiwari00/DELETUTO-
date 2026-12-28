import config from '../seo-pages.json'
import challenges from '../data/challenges.json'
import { freePaths, isAvailableChallenge } from './freePaths'

export type SeoPage = {
  path: string; title: string; description: string; heading: string; linkLabel: string
  kind: string; lastmod: string; intro: string
  sections: { heading: string; paragraphs: string[] }[]
  faqs: { question: string; answer: string }[]
  related: string[]
}
export const origin = config.origin
export const publicPages: SeoPage[] = [
  ...config.pages,
  {
    path: '/challenges', title: 'Practice Challenge Catalog | DELETUTO',
    description: 'Browse available web development, communication and UI/UX design briefs, with steps, deliverables and assessment criteria.',
    heading: 'Challenge Catalog', linkLabel: 'Practice challenges', kind: 'collection',
    lastmod: '2026-12-28', intro: 'Choose an available challenge, read the brief and inspect the deliverables before starting. Each task asks you to attempt your own solution, check the rubric and revise. Upcoming tracks are excluded from this public catalog.',
    sections: [], faqs: [], related: ['/explore', '/web-pilot']
  },
  ...challenges.filter(c => isAvailableChallenge(c.id)).map(c => ({
    path: '/challenges/' + c.id, title: c.title + ' | DELETUTO',
    description: c.objective, heading: c.title, linkLabel: c.title, kind: 'challenge',
    lastmod: '2026-12-28', intro: c.objective,
    sections: [], faqs: [], related: ['/challenges', freePaths.find(p => p.domainId === c.domainId)!.to]
  }))
]
export const documents = config.documents
export const publicEntries = [...publicPages, ...documents]
export function getSeoPage(path: string) { return publicPages.find(p => p.path === path) }
export function breadcrumbs(page: Pick<SeoPage, 'path' | 'title'>) {
  const parent = page.path.startsWith('/challenges/') ? '/challenges'
    : page.path.startsWith('/free-path/') || page.path === '/web-pilot' ? '/explore' : undefined
  return [{ name: 'DELETUTO', path: '/' },
    ...(parent ? [{ name: parent === '/challenges' ? 'Challenges' : 'Learning paths', path: parent }] : []),
    ...(page.path !== '/' ? [{ name: page.title.split(' | ')[0], path: page.path }] : [])]
}
export function structuredData(page: Pick<SeoPage, 'path' | 'title' | 'description'> & Partial<SeoPage>) {
  const home = origin + '/'
  const organization = { '@id': home + '#organization' }
  const graph: Record<string, unknown>[] = [
    { '@type': 'Organization', ...organization, name: 'DELETUTO', url: home,
      logo: origin + '/brand/deletuto-512.png',
      description: 'An independent practice-first learning platform for web development, communication and UI/UX design.',
      sameAs: ['https://www.instagram.com/deletuto.in/', 'https://github.com/satyamtiwari00/DELETUTO-'] },
    { '@type': 'WebSite', '@id': home + '#website', name: 'DELETUTO', url: home, inLanguage: 'en', publisher: organization },
    { '@type': page.kind === 'collection' ? 'CollectionPage' : 'WebPage', '@id': origin + page.path + '#page',
      url: origin + page.path, name: page.title, description: page.description,
      isPartOf: { '@id': home + '#website' }, inLanguage: 'en' }
  ]
  if (page.path === '/') graph.push({
    '@type': 'WebApplication', '@id': home + '#application', name: 'DELETUTO', url: home,
    applicationCategory: 'EducationalApplication', operatingSystem: 'Web browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR', description: 'Current free pilot' }
  })
  else graph.push({ '@type': 'BreadcrumbList', itemListElement: breadcrumbs(page).map((c, i) => ({
    '@type': 'ListItem', position: i + 1, name: c.name, item: origin + c.path
  })) })
  if (page.kind === 'course') graph.push({
    '@type': 'Course', '@id': origin + page.path + '#course', name: page.heading,
    description: page.description, url: origin + page.path, provider: { '@type': 'Organization', name: 'DELETUTO', ...organization },
    isAccessibleForFree: true, inLanguage: 'en'
  })
  if (page.kind === 'article') graph.push({
    '@type': 'Article', headline: page.heading, description: page.description,
    mainEntityOfPage: origin + page.path, author: { '@type': 'Organization', name: 'DELETUTO', ...organization },
    publisher: organization, dateModified: page.lastmod, inLanguage: 'en'
  })
  if (page.faqs?.length) graph.push({
    '@type': 'FAQPage', '@id': origin + page.path + '#faq',
    mainEntity: page.faqs.map(f => ({ '@type': 'Question', name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer } }))
  })
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function shareImage(path: string) {
  const names: Record<string, string> = {
    '/web-pilot': 'web-development', '/free-path/communication': 'communication', '/free-path/design': 'design'
  }
  return origin + (names[path] ? '/brand/og-' + names[path] + '.png' : '/brand/deletuto-share.png')
}
