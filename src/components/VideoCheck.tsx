import { useEffect, useId, useRef, useState } from 'react'
import { Button } from './ui'
import { MAX_VIDEO_SECONDS, MIN_VIDEO_SECONDS, readVideo, VIDEO_ACCEPT } from '../lib/videoCheck'

type State =
  | { type: 'idle' }
  | { type: 'loading' }
  | { type: 'error'; message: string }
  | { type: 'ready'; result: Awaited<ReturnType<typeof readVideo>> }

export function VideoCheck() {
  const [state, setState] = useState<State>({ type: 'idle' })
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  function reset() {
    active.current?.abort()
    active.current = null
    setState({ type: 'idle' })
    input.current?.focus()
  }

  async function inspect(file: File) {
    active.current?.abort()
    const ctrl = new AbortController()
    active.current = ctrl
    setState({ type: 'loading' })
    try {
      const result = await readVideo(file, ctrl.signal)
      if (!ctrl.signal.aborted) setState({ type: 'ready', result })
    } catch (err) {
      if (!ctrl.signal.aborted) setState({ type: 'error', message: err instanceof Error ? err.message : 'The video could not be read.' })
    }
  }

  const r = state.type === 'ready' ? state.result : undefined
  return <section aria-labelledby={id + '-title'} className="space-y-4">
    <h2 id={id + '-title'} className="text-xl">Check your exported video</h2>
    <p id={id + '-help'} className="text-sm leading-6 text-text-2">
      Choose an MP4 or WebM up to 64 MB. Your browser reads the duration and frame dimensions. The video is not played, uploaded, or saved by this check.
    </p>
    <label className="block text-sm font-medium" htmlFor={id}>Choose video</label>
    <input ref={input} id={id} type="file" accept={VIDEO_ACCEPT} aria-describedby={id + '-help'}
      className="block w-full max-w-full text-sm text-text-2 file:mr-2 file:rounded-control file:border file:border-ink-line file:bg-ink-raised file:px-2 file:py-2 file:text-text"
      onChange={e => {
        const file = e.currentTarget.files?.[0]
        e.currentTarget.value = ''
        if (file) void inspect(file)
      }} />
    {state.type === 'loading' && <p role="status" className="text-sm text-text-2">Reading video details…</p>}
    {state.type === 'error' && <p role="alert" className="text-sm text-bad">{state.message}</p>}
    {r && <div role="status" className="space-y-2 rounded-control border border-ink-line p-3 text-sm">
      <p><strong className="tabular">Duration: {r.seconds.toFixed(2)} seconds</strong> · <span className={r.durationOk ? 'text-ok' : 'text-warn'}>
        {r.durationOk ? 'Within' : 'Outside'} the {MIN_VIDEO_SECONDS}–{MAX_VIDEO_SECONDS} second target
      </span></p>
      <p><strong className="tabular">Frame: {r.width} × {r.height}</strong> · <span className={r.vertical ? 'text-ok' : 'text-warn'}>
        {r.orientation}{r.vertical ? '' : ' — export a vertical version for this challenge'}
      </span></p>
    </div>}
    {state.type !== 'idle' && <Button size="sm" onClick={reset}>{state.type === 'loading' ? 'Cancel check' : 'Clear result'}</Button>}
    <p className="text-xs leading-5 text-text-3">This checks only length and frame shape, not clarity, captions, sound or facts. Note your result in your submission if useful.</p>
  </section>
}
