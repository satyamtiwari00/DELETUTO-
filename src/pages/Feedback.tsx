import { useState } from 'react'
import { Link } from 'react-router-dom'
import { doloopAuth, useAccountState } from '../services/doloopAuth'
import { supportMail } from '../lib/contact'
import { Button, Card } from '../components/ui'

export default function Feedback() {
  const status = useAccountState()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  return <Card className="mx-auto max-w-xl space-y-5 p-6">
    <h1 className="text-2xl">Feedback and bugs</h1>
    <p>Tell us what you tried and what happened. Leave out personal details, passwords and private work.</p>
    {status === 'signed-in' ? <form className="space-y-4" onSubmit={async e => {
      e.preventDefault()
      const form = e.currentTarget
      const fields = new FormData(form)
      if (busy || !doloopAuth) return
      setBusy(true); setResult('')
      try {
        const {error} = await doloopAuth.rpc('doloop_feedback',{kind:fields.get('kind'), message:String(fields.get('message')).trim()})
        if (error) setResult(error.message === 'limit' ? 'Five reports sent this hour. Please try again later.' : 'Could not send. Check your access and connection, then retry or use email.')
        else { form.reset(); setResult('Sent to DELETUTO. Thank you for helping us improve.') }
      } catch { setResult('Could not send. Please retry.') } finally { setBusy(false) }
    }}>
      <label className="block">Type<select name="kind" className="field"><option>Feedback</option><option>Bug</option></select></label>
      <label className="block">Message<textarea name="message" className="field" rows={6} minLength={5} maxLength={1200} required /></label>
      <label className="block text-sm"><input type="checkbox" required /> Share this report with DELETUTO and link it to my account. <a className="underline" href="/privacy" target="_blank" rel="noreferrer">Privacy</a></label>
      <Button type="submit" disabled={busy} variant="primary">{busy ? 'Sending…' : 'Send report'}</Button>
      <p role="status">{result}</p>
    </form> : <Link className="block underline" to="/account">Sign in to send a report</Link>}
    <a className="block underline" href={supportMail('DELETUTO feedback')}>Contact support by email</a>
  </Card>
}
