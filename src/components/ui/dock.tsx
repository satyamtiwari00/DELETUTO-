// Adapted from @ibelick's Dock (21st.dev). Changes for DELETUTO: theme tokens instead of
// gray/dark: classes, router links, clientX for pointer maths, reduced-motion support.
import {
  motion,
  MotionValue,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type SpringOptions,
  AnimatePresence,
} from 'framer-motion'
import { Children, cloneElement, createContext, useContext, useEffect, useState, useRef, type ReactElement, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

const BASE_SIZE = 44 // minimum touch target
const DEFAULT_MAGNIFICATION = 64
const DEFAULT_DISTANCE = 120
const DEFAULT_PANEL_HEIGHT = 60

type DockContextType = { mouseX: MotionValue<number>; spring: SpringOptions; magnification: number; distance: number; labelBelow: boolean }
const DockContext = createContext<DockContextType | undefined>(undefined)

function useDock() {
  const context = useContext(DockContext)
  if (!context) throw new Error('useDock must be used within a Dock')
  return context
}

type DockProps = {
  children: ReactNode
  className?: string
  label?: string
  labelBelow?: boolean
  distance?: number
  panelHeight?: number
  magnification?: number
  spring?: SpringOptions
}

function Dock({
  children,
  className,
  label = 'Dock',
  labelBelow = false,
  spring = { mass: 0.1, stiffness: 150, damping: 12 },
  magnification = DEFAULT_MAGNIFICATION,
  distance = DEFAULT_DISTANCE,
  panelHeight = DEFAULT_PANEL_HEIGHT,
}: DockProps) {
  const mouseX = useMotionValue(Infinity)
  const reduced = useReducedMotion()

  return (
    <nav
      aria-label={label}
      onPointerMove={({ clientX, pointerType }) => { if (pointerType === 'mouse') mouseX.set(clientX) }}
      onPointerLeave={() => mouseX.set(Infinity)}
      className={cn('pointer-events-auto mx-auto flex w-fit max-w-full items-end gap-2 rounded-2xl border border-ink-line bg-ink-card px-2 pb-2 shadow-lg', className)}
      style={{ height: panelHeight }}
    >
      <DockContext.Provider value={{ mouseX, spring, distance, labelBelow, magnification: reduced ? BASE_SIZE : magnification }}>
        {children}
      </DockContext.Provider>
    </nav>
  )
}

type InjectedProps = { width?: MotionValue<number>; isHovered?: MotionValue<number> }

type DockItemProps = { to: string; label: string; active?: boolean; className?: string; children: ReactNode }

function DockItem({ to, label, active, children, className }: DockItemProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { distance, magnification, mouseX, spring } = useDock()
  const isHovered = useMotionValue(0)

  const mouseDistance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 }
    return val - rect.x - rect.width / 2
  })
  const widthTransform = useTransform(mouseDistance, [-distance, 0, distance], [BASE_SIZE, magnification, BASE_SIZE])
  const width = useSpring(widthTransform, spring)

  return (
    <motion.div
      ref={ref}
      style={{ width }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') isHovered.set(1) }}
      onPointerLeave={() => isHovered.set(0)}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) isHovered.set(1) }}
      onBlur={() => isHovered.set(0)}
      className={cn('relative inline-flex aspect-square items-center justify-center rounded-full', className)}
    >
      {Children.map(children, (child) => cloneElement(child as ReactElement<InjectedProps>, { width, isHovered }))}
      {to.startsWith('#')
        ? <a href={to} aria-label={label} className="absolute inset-0 rounded-full" />
        : <Link to={to} aria-label={label} aria-current={active ? 'page' : undefined} className="absolute inset-0 rounded-full" />}
    </motion.div>
  )
}

function DockLabel({ children, className, isHovered }: { children: ReactNode; className?: string } & InjectedProps) {
  const [visible, setVisible] = useState(false)
  const { labelBelow } = useDock()
  useEffect(() => isHovered?.on('change', (latest) => setVisible(latest === 1)), [isHovered])

  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          aria-hidden
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: 1, y: labelBelow ? 6 : -10 }}
          exit={{ opacity: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          className={cn('absolute left-1/2 z-30 w-fit whitespace-pre rounded-md border border-ink-line bg-ink-raised px-2 py-0.5 text-xs text-text', labelBelow ? 'top-full' : '-top-6', className)}
          style={{ x: '-50%' }}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

function DockIcon({ children, className, width }: { children: ReactNode; className?: string } & InjectedProps) {
  const fallback = useMotionValue(BASE_SIZE)
  const size = useTransform(width ?? fallback, (val) => val / 2)
  return (
    <motion.span aria-hidden style={{ width: size, height: size }} className={cn('flex items-center justify-center', className)}>
      {children}
    </motion.span>
  )
}

export { Dock, DockIcon, DockItem, DockLabel }
