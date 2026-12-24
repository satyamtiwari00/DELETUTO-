import { useEffect, useState, type RefObject } from 'react'
import { curvedEntrance } from './parabolicScroll'

const TARGETS = '.land-reveal-content > :not(.land-loop,.land-domain-grid,.land-evidence,.draft-example), .land-loop li, .land-domain-grid article, .land-evidence article'

/** Layout position that ignores the transforms we apply. */
function pageTop(element: HTMLElement) {
  let top = 0
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop
  return top
}

export function useLandingMotion(landing: RefObject<HTMLDivElement | null>) {
  const [activeSection, setActiveSection] = useState("main-content")
  useEffect(() => {
    const root = landing.current
    if (!root || !window.matchMedia) return
    const items = Array.from(root.querySelectorAll<HTMLElement>(TARGETS))
    const sections = ["main-content", "how-it-works", "skills", "demonstration"].map(id => root.querySelector<HTMLElement>("#"+id)).filter((el): el is HTMLElement => !!el)
    const viewport = root.querySelector<HTMLElement>('.land-viewport-measure')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let dirty = true
    let height = 0
    let maxScroll = 0
    let sectionTops: {id:string;top:number}[] = []
    let boxes: { top: number; column: number }[] = []

    const update = () => {
      frame = 0
      if (dirty) {
        height = viewport?.offsetHeight || window.innerHeight
        maxScroll = document.documentElement.scrollHeight - window.innerHeight
        sectionTops = sections.map(el => ({id:el.id, top:pageTop(el)}))
        boxes = items.map(item => ({ top: pageTop(item), column: Math.round(item.offsetLeft / Math.max(1, item.offsetWidth)) % 5 }))
        dirty = false
      }
      const scroll = Math.max(0, window.scrollY)
      const selected = sectionTops.filter(section => section.top <= scroll + height * .35).at(-1)?.id ?? "main-content"
      setActiveSection(selected)
      if (motion.matches) {
        items.forEach(item => ["--land-y","--land-tilt","--land-scale","--land-opacity"].forEach(name => item.style.removeProperty(name)))
        for (const name of ["--hero-travel","--hero-tilt","--hero-scale"]) root.style.removeProperty(name)
        return
      }
      const travel = Math.max(0, Math.min(1, scroll / Math.max(height * .9, 1)))
      root.style.setProperty("--hero-travel", (travel * travel * 28).toFixed(1)+"px")
      root.style.setProperty("--hero-tilt", (travel * 5).toFixed(2)+"deg")
      root.style.setProperty("--hero-scale", (1 - travel * .055).toFixed(3))
      items.forEach((item, index) => {
        const { top, column } = boxes[index]
        const next = curvedEntrance(top - scroll, height, mobile.matches, top, maxScroll, column)
        item.style.setProperty('--land-y', next.y.toFixed(1) + 'px')
        item.style.setProperty('--land-tilt', next.tilt.toFixed(2) + 'deg')
        item.style.setProperty('--land-scale', next.scale.toFixed(4))
        item.style.setProperty('--land-opacity', next.opacity.toFixed(3))
      })
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    const invalidate = () => { dirty = true; schedule() }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(invalidate)
    observer?.observe(root)
    void document.fonts?.ready.then(invalidate, () => {})
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', invalidate)
    motion.addEventListener?.('change', invalidate)
    schedule()
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', invalidate)
      motion.removeEventListener?.('change', invalidate)
    }
  }, [landing])
  return activeSection
}
