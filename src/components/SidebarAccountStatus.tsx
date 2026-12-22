import { useAccountState } from '../services/doloopAuth'
export default function SidebarAccountStatus() {
  const account = useAccountState()
  return <>{account === 'signed-in' ? 'Google account connected' : 'Account & settings'}</>
}
