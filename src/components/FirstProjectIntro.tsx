import { useId, useState } from 'react'
import { ArrowRight, Check, ClipboardList, FolderOpen, Lightbulb } from 'lucide-react'
import { Badge, Button, ButtonLink, Card, TextInput } from './ui'

const steps = [
  { title: 'कुछ बनाओ', detail: 'एक छोटा काम चुनो। क्या बनाना है और कहाँ से शुरू करना है, साफ़ लिखा मिलेगा।', icon: ClipboardList },
  { title: 'जाँचो और सुधारो', detail: 'अपना काम आज़माओ। देखो क्या चला और क्या बदलना है। अटको तो संकेत लो।', icon: Lightbulb },
  { title: 'काम का सबूत रखो', detail: 'क्या बनाया और कैसे जाँचा, लिखकर अपने काम के साथ सहेजो। यह तुम्हारे बनाए काम का रिकॉर्ड है।', icon: FolderOpen },
]

function ChecklistExample() {
  const id = useId()
  const [input, change] = useState('')
  const [task, setTask] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState(false)
  return (
    <Card as="section" className="min-w-0 bg-ink-deep p-4 sm:p-5">
      <h2 className="text-lg">अभी एक छोटा नमूना आज़माओ</h2>
      <p className="mt-2 text-sm leading-6 text-text-2">पढ़ाई की सूची में एक काम जोड़ो और उस पर निशान लगाओ। बाद में पहले स्तर में ऐसी सूची खुद बना सकते हो।</p>
      <form className="mt-4" onSubmit={e => {
        e.preventDefault()
        const value = input.trim()
        if (!value) { setError(true); return }
        setTask(value)
        setDone(false)
        setError(false)
        change('')
      }}>
        <label htmlFor={id} className="mb-1 block text-sm font-medium">पढ़ाई का काम</label>
        <div className="flex flex-wrap items-center gap-2">
          <TextInput id={id} className="min-w-[9rem] flex-1" maxLength={80}
            aria-invalid={error} aria-describedby={error ? id + '-error' : undefined} placeholder="जैसे: गणित के पाँच सवाल"
            value={input} onChange={e => { change(e.target.value); if (error) setError(false) }} />
          <Button type="submit" className="h-11">{task ? 'बदलो' : 'जोड़ो'}</Button>
        </div>
        {error && <p role="alert" id={id + '-error'} className="mt-2 text-sm text-bad">पहले कोई काम लिखो। खाली काम नहीं जुड़ता।</p>}
      </form>
      {task && <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-ink-line p-2.5 text-sm">
        <input type="checkbox" checked={done} onChange={e => setDone(e.target.checked)} className="size-4 shrink-0 accent-[#6b95ff]" />
        <span className={'min-w-0 break-words' + (done ? ' line-through' : '')}>{task}</span>
      </label>}
      <div role="status" className="mt-3 min-h-10 text-sm leading-6 text-text-2">
        {done ? <p><Check size={16} className="mr-1 inline text-teal" aria-hidden />जाँच सफल: काम पर निशान लगा। अब सोचो, पन्ना दोबारा खोलने पर भी यह निशान कैसे रहेगा?</p>
          : task ? <p>काम जुड़ गया। अब उस पर निशान लगाकर अगला हिस्सा जाँचो।</p>
          : <p>यह सिर्फ़ नमूना है। इसमें लिखा काम सहेजा या भेजा नहीं जाता।</p>}
      </div>
    </Card>
  )
}

export function FirstProjectIntro() {
  return (
    <div lang="hi">
      <section aria-labelledby="start-title" className="rounded-card border border-ink-line bg-ink-card p-5 sm:p-7">
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_0.85fr]">
          <div className="min-w-0">
            <Badge tone="teal">दूलूप · पहला प्रोजेक्ट</Badge>
            <h1 id="start-title" className="mt-4 max-w-[22ch] text-[30px] leading-tight sm:text-[42px]">ट्यूटोरियल देख लिया? अब खुद कुछ बनाओ।</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-text-2 sm:text-base">दूलूप में अपना पहला प्रोजेक्ट बनाओ, उसे आज़माकर सुधारो और जो बनाया उसका सबूत रखो। यह वीडियो देखने की जगह नहीं, सीख को काम में लगाने की जगह है।</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink to="/level-1" variant="primary" className="h-11">
                पहला स्तर शुरू करो <ArrowRight size={16} aria-hidden />
              </ButtonLink>
              <ButtonLink to="/challenges" className="h-11">सारे अभ्यास देखो</ButtonLink>
            </div>
            <p className="mt-3 text-xs leading-5 text-text-3">आप बिना खाते के शुरू कर सकते हैं। प्रोजेक्ट की प्रगति इसी ब्राउज़र में रहती है।</p>
          </div>
          <ChecklistExample />
        </div>
      </section>
      <section aria-labelledby="how-title" className="mt-7">
        <h2 id="how-title" className="mb-3 text-lg">पहला प्रोजेक्ट कैसे पूरा होगा?</h2>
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
