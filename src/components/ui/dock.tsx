import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue, type SpringOptions } from 'framer-motion'
import { createContext, useContext, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import './dock.css'

type DockProps = {
  children: ReactNode
  className?: string
  distance?: number
  panelHeight?: number
  magnification?: number
  spring?: SpringOptions
}
type DockContextValue = {
  mouseX: MotionValue<number>
  distance: number
  magnification: number
  spring: SpringOptions
}
const DockContext = createContext<DockContextValue | null>(null)
const ItemContext = createContext<MotionValue<number> | null>(null)

// @ibelick Dock: the tiles themselves expand from 44px to 80px, adjacent
// tiles follow the spring, and the row remains anchored at the bottom.
// Native links/buttons retain their own keyboard and accessibility semantics.
export function Dock({ children, className, distance = 150, panelHeight = 64,
  magnification = 80, spring = { mass: .1, stiffness: 150, damping: 12 } }: DockProps) {
  const mouseX = useMotionValue(Infinity)
  const reduced = useReducedMotion()
  return <DockContext.Provider value={{ mouseX, distance, magnification, spring }}>
    <div className="deletuto-dock-stage">
      <div className={cn('deletuto-dock', className)} style={{ minHeight: panelHeight }}
        onPointerMove={event => {
          const fine = event.pointerType === 'mouse' && !reduced && window.matchMedia('(min-width: 900px) and (pointer: fine)').matches
          mouseX.set(fine ? event.clientX : Infinity)
        }}
        onPointerLeave={() => mouseX.set(Infinity)}
        onPointerCancel={() => mouseX.set(Infinity)}>
        {children}
      </div>
    </div>
  </DockContext.Provider>
}

export function DockItem({ children, className }: { children: ReactNode; className?: string }) {
  const dock = useContext(DockContext)
  if (!dock) throw new Error('DockItem must be used inside Dock')
  const node = useRef<HTMLDivElement>(null)
  const distance = useTransform(dock.mouseX, value => {
    const rect = node.current?.getBoundingClientRect()
    return rect && Number.isFinite(value) ? Math.abs(value - rect.left - rect.width / 2) : Infinity
  })
  const widthTarget = useTransform(distance, [0, dock.distance], [dock.magnification, 44])
  const width = useSpring(widthTarget, dock.spring)
  return <motion.div ref={node} style={{ width, height: width }} className={cn('deletuto-dock-item', className)}>
    <ItemContext.Provider value={width}>{children}</ItemContext.Provider>
  </motion.div>
}

export function DockIcon({ children, className }: { children: ReactNode; className?: string }) {
  const width = useContext(ItemContext)
  if (!width) throw new Error('DockIcon must be used inside DockItem')
  const iconWidth = useTransform(width, value => value * .52)
  return <motion.span style={{ width: iconWidth, height: iconWidth }} className={cn('deletuto-dock-icon', className)} aria-hidden="true">{children}</motion.span>
}

export function DockLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('deletuto-dock-label', className)} aria-hidden="true">{children}</span>
}
