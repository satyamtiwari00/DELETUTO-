import { Bot, Briefcase, Code2, Database, FlaskConical, Megaphone, MessagesSquare, Palette, ShieldCheck, Workflow, type LucideIcon } from 'lucide-react'

const map: Record<string, LucideIcon> = { Bot, Briefcase, Code2, Database, FlaskConical, Megaphone, MessagesSquare, Palette, ShieldCheck, Workflow }

export function DomainIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = map[name] ?? Code2
  return <Icon size={size} strokeWidth={1.5} aria-hidden />
}
