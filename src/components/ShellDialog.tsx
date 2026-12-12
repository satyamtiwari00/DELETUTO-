import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/utils'

export function ShellDialog({ label, className, children, onClose }: {
  label: string; className?: string; children: ReactNode; onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const before = document.body.style.overflow
    node.showModal()
    document.body.style.overflow = 'hidden'
    node.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    return () => {
      node.close()
      document.body.style.overflow = before
      if (previous?.isConnected && previous.getClientRects().length) previous.focus()
    }
  }, [])
  return <dialog ref={ref} data-shell-dialog aria-label={label} className={cn('fixed m-0 overflow-hidden border border-ink-line bg-ink-card text-text backdrop:bg-black/50', className)}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) {
      const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect()
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onClose()
    } }}>
    {children}
  </dialog>
}
