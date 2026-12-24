// Adapted from @dillionverma's Interactive Hover Button (21st.dev). Changes for DELETUTO:
// theme tokens, optional `to` for navigation, keyboard focus state, hidden duplicate text.
import React from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface InteractiveHoverButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text?: string
  /** Render as a router link instead of a button. */
  to?: string
}

const base = 'group relative inline-flex min-h-12 min-w-32 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-ink-lineStrong bg-ink-card py-2 !pl-10 !pr-6 text-center font-semibold text-text'

function Content({ text }: { text: string }) {
  return (
    <>
      <span className="inline-block transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0 group-focus-visible:translate-x-12 group-focus-visible:opacity-0 motion-reduce:transition-none">
        {text}
      </span>
      <span aria-hidden className="absolute inset-0 z-10 flex translate-x-12 items-center justify-center gap-2 text-accent-ink opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none">
        <span>{text}</span>
        <ArrowRight size={18} />
      </span>
      <span aria-hidden className="absolute left-5 top-1/2 -mt-1 h-2 w-2 rounded-lg bg-accent transition-all duration-300 group-hover:left-0 group-hover:top-0 group-hover:mt-0 group-hover:h-full group-hover:w-full group-hover:scale-[1.8] group-focus-visible:left-0 group-focus-visible:top-0 group-focus-visible:mt-0 group-focus-visible:h-full group-focus-visible:w-full group-focus-visible:scale-[1.8] motion-reduce:transition-none" />
    </>
  )
}

const InteractiveHoverButton = React.forwardRef<HTMLButtonElement, InteractiveHoverButtonProps>(
  ({ text = 'Button', to, className, type = 'button', ...props }, ref) =>
    to ? (
      <Link to={to} className={cn(base, className)}><Content text={text} /></Link>
    ) : (
      <button ref={ref} type={type} className={cn(base, className)} {...props}><Content text={text} /></button>
    ),
)
InteractiveHoverButton.displayName = 'InteractiveHoverButton'

export { InteractiveHoverButton }
