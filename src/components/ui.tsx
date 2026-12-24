import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, type InputHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'
import { cn } from '../lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100'
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-strong',
  secondary: 'bg-ink-card text-text border border-ink-lineStrong hover:bg-ink-hover hover:border-text-3',
  ghost: 'text-text-2 hover:bg-ink-raised hover:text-text',
  danger: 'bg-ink-raised text-bad border border-ink-lineStrong hover:border-bad',
}
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-[13px]', md: 'min-h-11 px-4 text-sm', lg: 'h-12 px-5 text-[15px]' }
const btn = (v: Variant, s: Size, extra?: string) => cn(base, variants[v], sizes[s], "glass-control", "glass-control--" + v, extra)

export function Button({
  variant = 'secondary', size = 'md', className, loading, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} className={btn(variant, size, className)}>
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function ButtonLink({
  variant = 'secondary', size = 'md', className, ...rest
}: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link {...rest} className={btn(variant, size, className)} />
}

const tones = {
  neutral: 'text-text-2 bg-ink-raised',
  blue: 'text-info bg-info/10',
  teal: 'text-teal bg-teal/10',
  green: 'text-ok bg-ok/10',
  amber: 'text-warn bg-warn/10',
  red: 'text-bad bg-bad/10',
}
export function Badge({ tone = 'neutral', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium', tones[tone], className)}>{children}</span>
}

export function Card({ className, children, as: Tag = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return <Tag className={cn('glass-card rounded-card border border-ink-line bg-ink-card', className)}>{children}</Tag>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-[1.22] tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-text-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function EmptyState({ title, body, action, icon }: { title: string; body?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-ink-lineStrong p-8">
      <span className="text-text-3" aria-hidden>{icon ?? <Inbox size={20} strokeWidth={1.5} />}</span>
      <h2 className="text-lg">{title}</h2>
      {body && <p className="max-w-xl text-text-2">{body}</p>}
      {action && <div className="mt-1 flex flex-wrap gap-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-card border border-bad/40 bg-bad/5 p-6">
      <AlertTriangle size={20} strokeWidth={1.5} className="text-bad" aria-hidden />
      <h2 className="text-lg">{title}</h2>
      {body && <p className="max-w-xl text-text-2">{body}</p>}
      {action}
    </div>
  )
}

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn('animate-pulse rounded-control bg-ink-raised', className)} />
)

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <div className="grid gap-4 pt-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-card" />)}
      </div>
    </div>
  )
}

export function Field({
  label, hint, error, children, id,
}: { label: string; hint?: ReactNode; error?: string; children: (p: { id: string; describedBy?: string; invalid: boolean }) => ReactNode; id?: string }) {
  const auto = useId()
  const fid = id ?? auto
  const hintId = `${fid}-hint`
  const errId = `${fid}-err`
  const describedBy = [hint ? hintId : '', error ? errId : ''].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={fid} className="mb-1.5 block text-sm font-medium text-text">{label}</label>
      {hint && <p id={hintId} className="mb-2 text-[13px] leading-5 text-text-3">{hint}</p>}
      {children({ id: fid, describedBy, invalid: Boolean(error) })}
      {error && <p id={errId} className="mt-1.5 text-[13px] text-bad">{error}</p>}
    </div>
  )
}

export const TextInput = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn('field h-10', className)} />
export const TextArea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn('field min-h-[96px] resize-y leading-6', className)} />

export function Segmented<T extends string>({
  label, value, options, onChange,
}: { label: string; value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="glass-segmented inline-flex max-w-full flex-wrap gap-1 rounded-card border border-ink-line bg-ink-deep p-1">
      {options.map((o, index) => {
        const on = o.value === value
        return (
          <button
            key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1
                : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
              if (!delta) return
              e.preventDefault()
              const next = (index + delta + options.length) % options.length
              e.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
              onChange(options[next].value)
            }}
            className={cn(
              'h-10 rounded-control px-3 text-[13px] sm:h-8 transition-colors duration-150',
              on ? 'bg-accent/15 text-accent-strong ring-1 ring-inset ring-accent/35' : 'text-text-2 hover:text-text',
            )}
          >
            {o.label}
            {o.count !== undefined && <span className="tabular ml-1.5 font-mono text-xs text-text-3">{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function ProgressBar({ value, label, tone = 'blue' }: { value: number; label: string; tone?: 'blue' | 'teal' | 'green' }) {
  const color = tone === 'teal' ? 'bg-teal' : tone === 'green' ? 'bg-ok' : 'bg-accent'
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="h-1.5 overflow-hidden rounded-full bg-ink-raised">
      <div className={cn('h-full rounded-full transition-[width] duration-300 ease-out', color)} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Tabs<T extends string>({
  tabs, value, onChange, idPrefix,
}: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void; idPrefix: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
    onChange(tabs[next].value)
    refs.current[next]?.focus()
  }
  return (
    <div role="tablist" aria-label="Sections" className="flex gap-1 overflow-x-auto border-b border-ink-line">
      {tabs.map((t, i) => {
        const on = t.value === value
        return (
          <button
            key={t.value} ref={(el) => { refs.current[i] = el }} role="tab" id={`${idPrefix}-tab-${t.value}`}
            aria-selected={on} aria-controls={`${idPrefix}-panel`} tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.value)} onKeyDown={(e) => onKey(e, i)}
            className={cn(
              '-mb-px h-10 whitespace-nowrap border-b-2 px-3 text-sm transition-colors duration-150',
              on ? 'border-accent text-text' : 'border-transparent text-text-2 hover:text-text',
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

export function ConfirmDialog({
  open, title, body, confirmLabel, danger, onConfirm, onCancel,
}: { open: boolean; title: string; body: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref} onCancel={(e) => { e.preventDefault(); onCancel() }} onClick={(e) => { if (e.target === ref.current) onCancel() }}
      aria-labelledby="confirm-title"
      className="w-[min(92vw,440px)] rounded-panel border border-ink-lineStrong bg-ink-card p-0 text-text backdrop:bg-black/60"
    >
      <div className="p-6">
        <h2 id="confirm-title" className="text-lg">{title}</h2>
        <div className="mt-2 text-text-2">{body}</div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </dialog>
  )
}
