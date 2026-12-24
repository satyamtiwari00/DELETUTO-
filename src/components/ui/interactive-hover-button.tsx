import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../../lib/utils'
import './interactive-hover-button.css'

type InteractiveHoverButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { text?: string }
type InteractiveHoverLinkProps = Omit<LinkProps, 'children'> & { text: string }

// Adapted from Dillion Verma's Interactive Hover Button reference.
// One accessible name; the second copy and arrow are decorative.
function HoverContent({ text }: { text: string }) {
  return <>
    <span className="hover-action-rest"><span className="hover-action-dot" aria-hidden="true" />{text}</span>
    <span className="hover-action-fill" aria-hidden="true" />
    <span className="hover-action-active" aria-hidden="true">{text}<ArrowRight size={17} strokeWidth={2} /></span>
  </>
}

export const InteractiveHoverButton = forwardRef<HTMLButtonElement, InteractiveHoverButtonProps>(
  ({ text = 'Button', className, type = 'button', ...props }, ref) =>
    <button {...props} type={type} ref={ref} className={cn('hover-action', className)}><HoverContent text={text} /></button>,
)
InteractiveHoverButton.displayName = 'InteractiveHoverButton'

// Navigation must remain a native link rather than a button nested in a link.
export const InteractiveHoverLink = forwardRef<HTMLAnchorElement, InteractiveHoverLinkProps>(
  ({ text, className, ...props }, ref) =>
    <Link {...props} ref={ref} className={cn('hover-action', className)}><HoverContent text={text} /></Link>,
)
InteractiveHoverLink.displayName = 'InteractiveHoverLink'
