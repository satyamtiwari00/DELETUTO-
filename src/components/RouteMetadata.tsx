import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { origin, publicEntries, structuredData, shareImage } from '../lib/publicSeo'

export function RouteMetadata() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const page = publicEntries.find(candidate => candidate.path === path)
    const title = page?.title ?? 'DELETUTO | Practice Workspace'
    const description = page?.description ?? 'Practice skills and manage your learning progress in DELETUTO.'
    document.title = title
    const setMeta = (key: string, content: string, property = false) => {
      const attribute = property ? 'property' : 'name'
      let el = document.head.querySelector<HTMLMetaElement>('meta[' + attribute + '="' + key + '"]')
      if (!el) { el = document.createElement('meta'); el.setAttribute(attribute, key); document.head.append(el) }
      el.content = content
    }
    setMeta('description', description)
    const preview = document.querySelector('meta[name="deployment-indexing"]')?.getAttribute('content') === 'noindex'
    setMeta('robots', page && location.origin === origin && !preview ? 'index, follow' : 'noindex, follow')
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (page) {
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical) }
      canonical.href = origin + path
    } else canonical?.remove()
    for (const [key, value] of Object.entries({ title, description, url: page ? origin + path : '',
      type: page?.kind === 'article' ? 'article' : 'website',
      'image:alt': page?.imageAlt || title, site_name: 'DELETUTO', image: shareImage(path) })) setMeta('og:' + key, value, true)
    setMeta('twitter:card', 'summary_large_image')
    setMeta('twitter:title', title)
    setMeta('twitter:description', description)
    setMeta('twitter:image', shareImage(path))
    document.querySelectorAll('script[data-seo-schema]').forEach(el => el.remove())
    if (page) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.dataset.seoSchema = 'true'
      script.textContent = JSON.stringify(structuredData(page, search))
      document.head.append(script)
    }
  }, [pathname, search])
  useEffect(() => { window.dispatchEvent(new Event('deletuto:pageview')) }, [pathname])
  return null
}
