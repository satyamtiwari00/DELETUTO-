import { Moon, Sun } from 'lucide-react'
import { chooseTheme } from '../lib/appearance'
import { useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { DoloopMark } from '../components/DoloopMark'
import { supportMail } from '../lib/contact'
import './account.css'
import { returnWorkspace, returningFromGoogle, startGoogle, useAccountState } from '../services/doloopAuth'

export default function AccountPage() {
  const status = useAccountState()
  const [params] = useSearchParams()
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const signup = params.get('mode') === 'signup'
  // Do not display unsanitized provider error strings or log authentication state.
  const initialCallback = useLocation().key === 'default' && returningFromGoogle
  const workspace = returnWorkspace(params.get('workspace'), initialCallback)
  const callbackError = (initialCallback && status === 'signed-out') || params.has('error') || new URLSearchParams(location.hash.slice(1)).has('error')
  if (status === 'signed-in') return <Navigate replace to={workspace ? '/workspace/' + workspace : '/app'} />

  async function connect() {
    if (!agreed) return
    setBusy(true); setError('')
    if (!await startGoogle(workspace)) {
      setError('Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }

  return <div className="auth-page">
    <header className="auth-header">
      <Link to="/" className="auth-home" aria-label="DELETUTO home">
        <DoloopMark full />
      </Link>
      <button type="button" className="theme-pill" aria-label="Toggle color theme" onClick={() => chooseTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')}><span className="theme-thumb" aria-hidden="true"/><Moon className="theme-moon" size={17} aria-hidden/><Sun className="theme-sun" size={17} aria-hidden/></button>
    </header>
    <main className="auth-content" aria-labelledby="account-title">
      <h1 id="account-title">{signup ? 'Create your account' : 'Welcome back'}</h1>
      <p className="auth-intro">{signup ? 'Your attempts and evidence stay local by default.' : 'Sign in to continue your practice loop.'}</p>
      {status === 'loading' && <p role="status" className="auth-notice">Checking your session…</p>}
      {status === 'unavailable' && <p role="status" className="auth-notice">Account sign-in is not configured for this deployment yet.</p>}
      {status === 'signed-out' && <label className="my-3 block max-w-sm text-sm">
        <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /> I agree to the Terms and allow DELETUTO to use my Google name, email and profile picture for my account. If under 18, I have parent or guardian permission.
      </label>}
      {(status === 'signed-out' || status === 'unavailable') && <button type="button" className="auth-google" disabled={status === 'unavailable' || busy || !agreed} aria-busy={busy} onClick={connect}>
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false">
          <path fill="#4285f4" d="M21.35 12.4c0-.69-.06-1.35-.17-2H12v3.79h5.24a4.48 4.48 0 0 1-1.94 2.94l3.14 2.44c1.84-1.7 2.91-4.2 2.91-7.17z"/>
          <path fill="#34a853" d="M12 22c2.62 0 4.82-.86 6.44-2.43l-3.14-2.44c-.86.58-1.96.93-3.3.93-2.53 0-4.68-1.71-5.45-4.02L3.3 16.56A10 10 0 0 0 12 22z"/>
          <path fill="#fbbc05" d="M6.55 14.04a6.01 6.01 0 0 1 0-4.08L3.3 7.44a10 10 0 0 0 0 9.12l3.25-2.52z"/>
          <path fill="#ea4335" d="M12 5.94c1.44 0 2.71.5 3.73 1.47l2.78-2.78C16.82 3.05 14.62 2 12 2A10 10 0 0 0 3.3 7.44l3.25 2.52c.77-2.31 2.92-4.02 5.45-4.02z"/>
        </svg>
        {busy ? 'Connecting to Google…' : 'Continue with Google'}
      </button>}
      {(error || callbackError) && <p role="alert" className="auth-error">{error || 'Sign-in did not complete. Retry in the same browser with site storage enabled.'}</p>}
      {signup ? <p className="auth-switch">Already have an account? <Link to="/account">Sign in</Link></p>
        : <p className="auth-switch">Don’t have an account? <Link to="/account?mode=signup">Sign up</Link></p>}
    </main>
    <footer className="auth-footer">
      <Link to="/explore">Explore free learning paths without an account</Link>
      <p>Read the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>
      <p>Signing in does not sync practice or hide it on a shared browser.</p>
      <a href={supportMail('DELETUTO sign-in help')}>Need help signing in?</a>
    </footer>
  </div>
}
