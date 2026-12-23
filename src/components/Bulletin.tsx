import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { doloopAuth, useAccountState } from '../services/doloopAuth'

type Copy = Record<string,string>
let pending: Promise<Copy> | undefined
function read() {
  if (!pending) pending = (async () => {
    const response = await doloopAuth?.rpc('doloop_public_copy')
    return (response?.data || {}) as Copy
  })().catch(() => ({})).finally(() => { pending = undefined })
  return pending
}
export function useCopy() {
  const [copy, setCopy] = useState<Copy>({})
  useEffect(() => {
    let live = true
    const update = () => { void read().then(value => { if (live) setCopy(value) }) }
    update()
    window.addEventListener('focus', update)
    return () => { live = false; window.removeEventListener('focus', update) }
  }, [])
  return copy
}
export function Bulletin() {
  const { notice } = useCopy()
  const [hidden,hide] = useState('')
  if (!notice || hidden === notice) return null
  return <aside className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-ink-line p-4 text-sm">
    <div className="min-w-0 whitespace-pre-wrap break-words"><strong>DELETUTO update</strong><p>{notice}</p></div>
    <button type="button" onClick={() => hide(notice)} className="p-2 underline">Dismiss</button>
  </aside>
}
export function OwnerLink() {
  const status = useAccountState()
  const [role,setRole] = useState('')
  useEffect(() => {
    let live = true
    setRole('')
    if (status === 'signed-in') void doloopAuth?.rpc('doloop_access').then(({data}) => { if (live) setRole(data) })
    return () => { live = false }
  }, [status])
  if (status !== 'signed-in') return null
  if (role === 'blocked') return <span>Cloud access restricted. Contact support for help.</span>
  return role === 'owner' ? <Link className="py-3 font-semibold underline" to="/admin">Admin panel</Link> : null
}
