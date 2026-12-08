import { Fragment, type ReactNode } from 'react'

/** Small safe renderer: code fences, bullets, numbered lists, bold and inline code. No raw HTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i} className="font-medium text-text">{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={i} className="rounded bg-ink-deep px-1 py-0.5 font-mono text-[13px]">{part.slice(1, -1)}</code>
    return <Fragment key={i}>{part}</Fragment>
  })
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.split(/```/)
  return (
    <div className="space-y-3">
      {blocks.map((block, bi) => {
        if (bi % 2 === 1) {
          const code = block.replace(/^[a-zA-Z0-9_+-]*\n/, '').replace(/\n$/, '')
          return <pre key={bi} className="overflow-x-auto rounded-control bg-ink-deep p-3 font-mono text-[13px] leading-5"><code>{code}</code></pre>
        }
        const lines = block.split('\n')
        const out: ReactNode[] = []
        let list: { ordered: boolean; items: string[] } | null = null
        const flush = () => {
          if (!list) return
          const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>)
          out.push(list.ordered
            ? <ol key={`l${out.length}`} className="list-decimal space-y-1 pl-5">{items}</ol>
            : <ul key={`l${out.length}`} className="list-disc space-y-1 pl-5">{items}</ul>)
          list = null
        }
        for (const raw of lines) {
          const line = raw.trimEnd()
          const bullet = line.match(/^\s*[-*]\s+(.*)/)
          const num = line.match(/^\s*\d+[.)]\s+(.*)/)
          if (bullet || num) {
            const ordered = Boolean(num)
            if (list && list.ordered !== ordered) flush()
            list = list ?? { ordered, items: [] }
            list.items.push((bullet ?? num)![1])
          } else {
            flush()
            if (line.trim()) out.push(<p key={`p${out.length}`}>{inline(line.replace(/^#{1,4}\s+/, ''))}</p>)
          }
        }
        flush()
        return <Fragment key={bi}>{out}</Fragment>
      })}
    </div>
  )
}
