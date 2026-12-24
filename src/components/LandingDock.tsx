import { Code2, ListChecks, Workflow } from 'lucide-react'
import { Dock, DockIcon, DockItem, DockLabel } from '@/components/ui/dock'

const items = [
  { to: '#how-it-works', label: 'How it works', icon: Workflow },
  { to: '#skills', label: 'Skills', icon: ListChecks },
  { to: '#demonstration', label: 'Example', icon: Code2 },
]

/** Landing page section links, shown beside Sign in and Sign up. */
export default function LandingDock() {
  return (
    <Dock label="Primary" labelBelow panelHeight={54} magnification={52} distance={90} className="land-dock items-center !gap-2 !pb-0 shadow-none">
      {items.map(({ to, label, icon: Icon }) => (
        <DockItem key={to} to={to} label={label} className="bg-ink-raised text-text-2">
          <DockLabel>{label}</DockLabel>
          <DockIcon><Icon className="h-full w-full" /></DockIcon>
        </DockItem>
      ))}
    </Dock>
  )
}
