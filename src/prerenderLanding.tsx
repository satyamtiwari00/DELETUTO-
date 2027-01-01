import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import { PublicPageContent, PublicChallengeBrief, PublicChallengeCatalog } from './components/PublicPageContent'
export { publicPages, documents, structuredData, shareImage } from './lib/publicSeo'
export { challenges } from './data'
export { freePaths } from './lib/freePaths'
export { webTasks } from './lib/webPilot'
export function renderLanding() {
  return renderToStaticMarkup(<StaticRouter location="/"><LandingPage /></StaticRouter>)
}
export function renderPublicContent(path: string) {
  return renderToStaticMarkup(<>
    <PublicPageContent path={path} />
    {path === '/challenges' && <PublicChallengeCatalog />}
    {path.startsWith('/challenges/') && <PublicChallengeBrief id={path.split('/')[2]} />}
  </>)
}
