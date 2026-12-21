import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Button, ButtonLink } from '../components/ui'
import { signOutHere, useAccountState } from '../services/doloopAuth'
import LearnerJourney from './LearnerJourney'

export default function JourneyEntry() {
  const status = useAccountState()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (status === 'loading') return <p role="status">Checking your DOLOOP session…</p>
  if (status !== 'signed-in') return <Navigate replace to="/account" />

  async function leave() {
    setBusy(true); setFailed(false)
    if (!await signOutHere()) setFailed(true)
    setBusy(false)
  }

  return <>
    <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
      <ButtonLink to="/" size="sm" variant="ghost">Visit homepage</ButtonLink>
      <Button size="sm" disabled={busy} type="button" onClick={leave}>Sign out</Button>
      {failed && <p role="alert" className="text-sm text-bad">Could not sign out. Please try again.</p>}
    </div>
    <LearnerJourney />
  </>
}
