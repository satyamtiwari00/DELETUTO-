import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Button, Card } from '../components/ui'
import { startGoogle, useAccountState } from '../services/doloopAuth'

export default function AccountPage() {
  const status = useAccountState()
  const [params] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const signup = params.get('mode') === 'signup'
  // Do not display unsanitized provider error strings or log authentication state.
  const callbackError = params.has('error') || new URLSearchParams(location.hash.slice(1)).has('error')
  if (status === 'signed-in') return <Navigate replace to="/journey" />

  async function connect() {
    setBusy(true); setError('')
    if (!await startGoogle()) {
      setError('Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }

  return <main className="mx-auto grid min-h-screen max-w-md content-center px-5 py-10">
    <Link to="/" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-text-2"><ArrowLeft size={17} aria-hidden /> Back to DOLOOP</Link>
    <Card className="space-y-4 p-5 sm:p-7" as="section">
      <p className="text-sm font-semibold tracking-widest text-accent">DOLOOP</p>
      <h1 className="text-2xl font-semibold">{signup ? 'Create your DOLOOP account' : 'Sign in to DOLOOP'}</h1>
      <p className="text-sm text-text-2">Continue with Google to open your learning path. If this is your first time, Google sign-in creates an account.</p>
      {status === 'loading' && <p role="status" className="text-sm">Checking your session…</p>}
      {status === 'unavailable' && <p role="status" className="text-sm text-text-2">Account sign-in is not configured for this deployment yet.</p>}
      {status === 'signed-out' && <Button type="button" className="w-full" variant="primary" disabled={busy} onClick={connect}>{busy ? 'Connecting to Google…' : 'Continue with Google'}</Button>}
      {(error || callbackError) && <p role="alert" className="text-sm text-bad">{error || 'Sign-in did not complete. Please try again.'}</p>}
      <div className="space-y-2 border-t border-ink-line pt-4 text-sm text-text-2">
        {signup ? <p>Already have an account? <Link className="text-accent underline" to="/account">Sign in</Link></p>
          : <p>New to DOLOOP? <Link className="text-accent underline" to="/account?mode=signup">Sign up</Link></p>}
        <p>Your current practice stays in this browser. Sign-in alone does not sync projects or make browser-local data private on a shared device.</p>
        <Link className="inline-flex min-h-11 items-center text-text underline" to="/web-pilot">Try the free web pilot without an account</Link>
      </div>
    </Card>
  </main>
}
