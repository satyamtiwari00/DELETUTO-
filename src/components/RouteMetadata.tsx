import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import seo from '../seo-pages.json'

export function RouteMetadata() {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const page = seo.pages.find(candidate => candidate.path === path)
    document.title = page?.title ?? 'DELETUTO | Practice Workspace'
    const setMeta = (name: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.name = name
        document.head.append(element)
      }
      element.content = content
    }
    setMeta('description', page?.description ?? 'Practice skills and manage your learning progress in DELETUTO.')
    setMeta('robots', page && location.origin === seo.origin ? 'index, follow' : 'noindex, follow')
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!page) { canonical?.remove(); return }
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.append(canonical)
    }
    canonical.href = seo.origin + page.path
  }, [pathname])
  return null
}
