import { useId, useState } from 'react'
import { ArrowRight, Check, ClipboardList, FolderOpen, Lightbulb } from 'lucide-react'
import { Badge, Button, ButtonLink, Card, TextInput } from './ui'

const steps = [
  { title: 'Build something', detail: 'Pick a small project. The brief shows what to build and where to start.', icon: ClipboardList },
  { title: 'Test and improve it', detail: 'Try your work, see what needs fixing, and use a hint if you get stuck.', icon: Lightbulb },
  { title: 'Keep the proof', detail: 'Save what you made and how you tested it in your portfolio.', icon: FolderOpen },
]

function ChecklistExample() {
  const id = useId()
  const [input, change] = useState('')
  const [task, setTask] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState(false)
  return (
    <Card as="section" className="min-w-0 bg-ink-deep p-4 sm:p-5">
      <h2 className="text-lg">Try a study checklist</h2>
      <p className="mt-2 text-sm leading-6 text-text-2">Add a task, mark it done, then start Level 1 and build your own.</p>
      <form className="mt-4" onSubmit={e => {
        e.preventDefault()
        const value = input.trim()
        if (!value) { setError(true); return }
        setTask(value)
        setDone(false)
        setError(false)
        change('')
      }}>
        <label htmlFor={id} className="mb-1 block text-sm font-medium">Study task</label>
        <div className="flex flex-wrap items-center gap-2">
          <TextInput id={id} className="min-w-[9rem] flex-1" maxLength={80}
            aria-invalid={error} aria-describedby={error ? id + '-error' : undefined} placeholder="Example: Solve five math problems"
            value={input} onChange={e => { change(e.target.value); if (error) setError(false) }} />
          <Button type="submit" className="h-11">{task ? 'Replace task' : 'Add task'}</Button>
        </div>
        {error && <p role="alert" id={id + '-error'} className="mt-2 text-sm text-bad">Enter a task first. Blank tasks cannot be added.</p>}
      </form>
      {task && <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-ink-line p-2.5 text-sm">
        <input type="checkbox" checked={done} onChange={e => setDone(e.target.checked)} className="size-4 shrink-0 accent-accent" />
        <span className={'min-w-0 break-words' + (done ? ' line-through' : '')}>{task}</span>
      </label>}
      <div role="status" className="mt-3 min-h-10 text-sm leading-6 text-text-2">
        {done ? <p><Check size={16} className="mr-1 inline text-teal" aria-hidden />Test passed: the task is marked done. How would you make it stay done after a refresh?</p>
          : task ? <p>Task added. Mark it done to test the next step.</p>
          : <p>This is a demo. Nothing you enter here is saved or sent.</p>}
      </div>
    </Card>
  )
}

export function FirstProjectIntro() {
  return (
    <div>
      <section aria-labelledby="start-title" className="rounded-card border border-ink-line bg-ink-card p-5 sm:p-8">
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_0.85fr]">
          <div className="min-w-0">
            <Badge tone="teal">DELETUTO · First project</Badge>
            <h1 id="start-title" className="mt-4 max-w-[22ch] text-[30px] font-semibold leading-tight tracking-tight sm:text-[44px]">Watched the tutorial? Now build something yourself.</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-text-2 sm:text-base">Build your first project, test and improve it, then keep the proof. DELETUTO helps you put what you learned into practice.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink to="/level-1" variant="primary" className="h-11">
                Start Level 1 <ArrowRight size={16} aria-hidden />
              </ButtonLink>
              <ButtonLink to="/challenges" className="h-11">Browse challenges</ButtonLink>
            </div>
            <p className="mt-3 text-xs leading-5 text-text-3">No account required. Your project progress stays in this browser.</p>
          </div>
          <ChecklistExample />
        </div>
      </section>
      <section aria-labelledby="how-title" className="mt-7">
        <h2 id="how-title" className="mb-3 text-lg">How does your first project work?</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map(({ title, detail, icon: Icon }) => (
            <li key={title}><Card className="h-full p-4">
              <Icon size={19} className="text-teal" aria-hidden />
              <h3 className="mt-2 font-medium">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-text-2">{detail}</p>
            </Card></li>
          ))}
        </ol>
      </section>
    </div>
  )
}
