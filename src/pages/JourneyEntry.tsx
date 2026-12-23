import { Navigate } from 'react-router-dom'
import { useAccountState } from '../services/doloopAuth'
import LearnerJourney from './LearnerJourney'

export default function JourneyEntry() {
  const status = useAccountState()
  if (status === 'loading') return <p role="status">Checking your DELETUTO session…</p>
  if (status !== 'signed-in') return <Navigate replace to="/account" />

  return <LearnerJourney />
}
