import config from '../seo-pages.json'
import { challenges, getChallenge, getSubskill } from '../data'
import { freePaths, isAvailableChallenge } from './freePaths'

export type SeoPage = {
  path: string; title: string; description: string; heading: string; linkLabel: string
  datePublished?: string; imageAlt?: string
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
    lastmod: '2027-01-01', intro: 'Choose an available challenge, read the brief and inspect the deliverables before starting. Each task asks you to attempt your own solution, check the rubric and revise. Upcoming tracks are excluded from this public catalog.',
    sections: [], faqs: [], related: ['/explore', '/web-pilot']
  },
  ...challenges.filter(c => isAvailableChallenge(c.id)).map(c => ({
    path: '/challenges/' + c.id, title: c.title + ' | DELETUTO',
    description: c.objective, heading: c.title, linkLabel: c.title, kind: 'challenge',
    lastmod: c.id === 'accessible-navigation-drawer' ? '2027-01-01' : '2026-12-28', intro: c.objective,
    sections: [], faqs: [], related: ['/challenges', freePaths.find(p => p.domainId === c.domainId)!.to]
  }))
]
export const documents = config.documents
export const publicEntries: Metadata[] = [...publicPages, ...documents]
export function getSeoPage(path: string) { return publicPages.find(p => p.path === path) }
export function breadcrumbs(page: Pick<SeoPage, 'path' | 'title'>) {
  const parent = page.path.startsWith('/challenges/') ? '/challenges'
    : page.path.startsWith('/free-path/') || page.path === '/web-pilot' ? '/explore' : undefined
  return [{ name: 'DELETUTO', path: '/' },
    ...(parent ? [{ name: parent === '/challenges' ? 'Challenges' : 'Learning paths', path: parent }] : []),
    ...(page.path !== '/' ? [{ name: page.title.split(' | ')[0], path: page.path }] : [])]
}
type Metadata = Pick<SeoPage, 'path' | 'title' | 'description'> & Partial<SeoPage>
const ref = (id: string) => ({ '@id': id })

export function structuredData(page: Metadata, search = '') {
  const home = origin + '/'
  const url = origin + page.path
  const organization = ref(home + '#organization')
  const website = ref(home + '#website')
  const current = ref(url + '#page')
  const service = ref(home + '#service')
  const application = ref(home + '#application')
  const offer = ref(home + 'pricing#pilot')
  const publisher = { '@type': 'Organization', ...organization, name: 'DELETUTO' }
  const pageType = page.path === '/about' ? 'AboutPage' : page.path === '/contact' ? 'ContactPage'
    : page.kind === 'collection' ? 'CollectionPage' : 'WebPage'
  const document: Record<string, unknown> = {
    '@type': pageType, ...current, url, name: page.title, description: page.description,
    isPartOf: website, inLanguage: 'en', publisher: organization
  }
  const company: Record<string, unknown> = {
    ...publisher, url: home, logo: origin + '/brand/deletuto-512.png',
    description: 'An independent practice-first learning platform for web development, communication and UI/UX design.',
    sameAs: ['https://www.instagram.com/deletuto.in/']
  }
  const graph: Record<string, unknown>[] = [
    company, { '@type': 'WebSite', ...website, name: 'DELETUTO', url: home, inLanguage: 'en', publisher: organization },
    document
  ]
  if (page.path !== '/') {
    const trail = ref(url + '#breadcrumb')
    document.breadcrumb = trail
    graph.push({ '@type': 'BreadcrumbList', ...trail, itemListElement: breadcrumbs(page).map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: origin + c.path
    })) })
  }
  const main = (type: string | string[], fragment: string, fields: Record<string, unknown>) => {
    const id = ref(url + '#' + fragment)
    document.mainEntity = id
    graph.push({ '@type': type, ...id, mainEntityOfPage: current, ...fields })
  }
  if (page.path === '/' || page.path === '/pricing') {
    document.mainEntity = page.path === '/' ? application : service
    document.about = page.path === '/' ? service : application
    graph.push({
      '@type': 'WebApplication', ...application, name: 'DELETUTO', url: home,
      applicationCategory: 'EducationalApplication', operatingSystem: 'Web browser',
      provider: organization, isAccessibleForFree: true, offers: offer
    }, {
      '@type': 'Service', ...service, name: 'DELETUTO skills practice', url: home,
      serviceType: 'Online web development, communication and UI/UX practice', provider: organization, offers: offer
    }, {
      '@type': 'Offer', ...offer, price: '0', priceCurrency: 'INR', url: home + 'pricing',
      seller: organization, itemOffered: [application, service],
      description: 'Current free pilot with three practice paths. AI feedback is subject to availability and usage limits.'
    })
  }
  if (page.kind === 'collection') {
    const params = new URLSearchParams(search)
    const filtered = ['q', 'domain', 'level', 'status'].some(key => params.get(key))
    const entries = page.path === '/explore'
      ? freePaths.map(p => ({ path: p.to, name: p.label }))
      : publicPages.filter(p => p.kind === 'challenge').map(p => ({ path: p.path, name: p.heading }))
    if (!filtered) main('ItemList', 'list', {
      numberOfItems: entries.length, itemListElement: entries.map((item, i) => ({
        '@type': 'ListItem', position: i + 1, name: item.name, url: origin + item.path
      }))
    })
  }
  if (page.kind === 'challenge') {
    const c = getChallenge(page.path.split('/').pop())!
    main(['CreativeWork', 'LearningResource'], 'brief', {
      name: c.title, description: c.objective, url, publisher: organization, inLanguage: 'en',
      learningResourceType: 'Practice challenge', educationalUse: 'Practice', educationalLevel: c.level,
      timeRequired: 'PT' + c.estimatedMinutes + 'M', isAccessibleForFree: true,
      about: { '@type': 'Thing', name: getSubskill(c.domainId, c.subskillId)?.name || c.title }
    })
  }
  if (page.kind === 'course') {
    const path = freePaths.find(p => p.to === page.path)!
    main('Course', 'course', {
      name: page.heading, description: page.description, url, provider: publisher,
      learningResourceType: 'Self-paced practice path', teaches: path.label,
      isAccessibleForFree: true, inLanguage: 'en',
      // The web pilot uses its own HTML/CSS tasks, not the independent web catalog.
      hasPart: path.id === 'web' ? undefined : path.projects.map(id => ref(home + 'challenges/' + id + '#brief'))
    })
  }
  if (page.kind === 'article') main('Article', 'article', {
    headline: page.heading, description: page.description, url, author: publisher, publisher: organization,
    datePublished: page.datePublished, dateModified: page.lastmod, image: shareImage(page.path), inLanguage: 'en'
  })
  if (page.path === '/about') document.mainEntity = organization
  if (page.path === '/contact') {
    document.about = organization
    main('ContactPoint', 'support', { email: 'satyamtiwari100221@gmail.com', contactType: 'customer support', url })
    company.contactPoint = document.mainEntity
  }
  if (page.path === '/refunds') document.about = service
  if (page.path === '/privacy' || page.path === '/terms') document.dateModified = page.lastmod
  if (page.faqs?.length) {
    const faq = ref(url + '#faq')
    document.hasPart = faq
    graph.push({
      '@type': 'WebPageElement', ...faq, name: 'Frequently asked questions', isPartOf: current,
      mainEntity: page.faqs.map(f => ({ '@type': 'Question', name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer } }))
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function shareImage(path: string) {
  const names: Record<string, string> = {
    '/web-pilot': 'web-development', '/free-path/communication': 'communication', '/free-path/design': 'design'
  }
  if (getSeoPage(path)?.kind === 'article') return origin + '/media/' + path.split('/').pop() + '.png'
  return origin + (names[path] ? '/brand/og-' + names[path] + '.png' : '/brand/deletuto-share.png')
}
