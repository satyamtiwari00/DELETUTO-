import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue, type SpringOptions } from 'framer-motion'
import { createContext, useContext, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import './dock.css'

type DockProps = {
  children: ReactNode
  className?: string
  distance?: number
  magnification?: number
  spring?: SpringOptions
}
type DockContextValue = {
  pointerX: MotionValue<number>
  distance: number
  magnification: number
  spring: SpringOptions
}
const DockContext = createContext<DockContextValue | null>(null)

// Adapted from @ibelick's Dock. Fixed hit areas, native links, no layout
// shifts when icons magnify, and no magnification on touch/reduced motion.
export function Dock({ children, className, distance = 110, magnification = 1.32,
  spring = { mass: .15, stiffness: 190, damping: 19 } }: DockProps) {
  const pointerX = useMotionValue(Infinity)
  const reduced = useReducedMotion()
  return <DockContext.Provider value={{ pointerX, distance, magnification, spring }}>
    <div className={cn('deletuto-dock', className)}
      onPointerMove={event => pointerX.set(event.pointerType === 'mouse' && !reduced ? event.clientX : Infinity)}
      onPointerLeave={() => pointerX.set(Infinity)}
      onPointerCancel={() => pointerX.set(Infinity)}>
      {children}
    </div>
  </DockContext.Provider>
}

export function DockItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('deletuto-dock-item', className)}>{children}</div>
}

export function DockIcon({ children, className }: { children: ReactNode; className?: string }) {
  const node = useRef<HTMLSpanElement>(null)
  const dock = useContext(DockContext)
  if (!dock) throw new Error('DockIcon must be used inside Dock')
  const transform = useTransform(dock.pointerX, value => {
    const item = node.current?.parentElement
    if (!item || !Number.isFinite(value)) return 1
    // Pointer clientX and the stable anchor's rectangle share viewport coordinates.
    const box = item.getBoundingClientRect()
    const normalized = Math.min(1, Math.abs(value - box.left - box.width / 2) / dock.distance)
    return 1 + (dock.magnification - 1) * (1 - normalized) ** 2
  })
  const scale = useSpring(transform, dock.spring)
  return <motion.span ref={node} style={{ scale }} className={cn('deletuto-dock-icon', className)} aria-hidden="true">{children}</motion.span>
}

export function DockLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('deletuto-dock-label', className)} aria-hidden="true">{children}</span>
}
