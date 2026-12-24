import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import LandingPage from './pages/LandingPage'

// Use the actual initial landing component, never a second approximation.
export function renderLanding() {
  return renderToStaticMarkup(<StaticRouter location="/"><LandingPage /></StaticRouter>)
}
