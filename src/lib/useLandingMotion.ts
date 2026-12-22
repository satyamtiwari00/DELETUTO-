import { useEffect, type RefObject } from 'react'
import { curvedEntrance } from './parabolicScroll'

const TARGETS = '.land-reveal-content > :not(.land-loop,.land-domain-grid,.land-evidence), .land-loop li, .land-domain-grid article, .land-evidence article'

/** Layout position that ignores the transforms we apply. */
function pageTop(element: HTMLElement) {
  let top = 0
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop
  return top
}

export function useLandingMotion(landing: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = landing.current
    if (!root || !window.matchMedia) return
    const items = Array.from(root.querySelectorAll<HTMLElement>(TARGETS))
    const preview = root.querySelector<HTMLElement>('.land-preview')
    const viewport = root.querySelector<HTMLElement>('.land-viewport-measure')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let dirty = true
    let height = 0
    let maxScroll = 0
    let boxes: { top: number; column: number }[] = []

    const update = () => {
      frame = 0
      if (motion.matches) {
        items.forEach(item => ['--land-y', '--land-tilt', '--land-scale', '--land-opacity'].forEach(name => item.style.removeProperty(name)))
        preview?.style.removeProperty('--land-lid')
        return
      }
      if (dirty) {
        height = viewport?.offsetHeight || window.innerHeight
        maxScroll = document.documentElement.scrollHeight - window.innerHeight
        boxes = items.map(item => ({ top: pageTop(item), column: Math.round(item.offsetLeft / Math.max(1, item.offsetWidth)) % 5 }))
        dirty = false
      }
      const scroll = Math.max(0, window.scrollY)
      items.forEach((item, index) => {
        const { top, column } = boxes[index]
        const next = curvedEntrance(top - scroll, height, mobile.matches, top, maxScroll, column)
        item.style.setProperty('--land-y', next.y.toFixed(1) + 'px')
        item.style.setProperty('--land-tilt', next.tilt.toFixed(2) + 'deg')
        item.style.setProperty('--land-scale', next.scale.toFixed(4))
        item.style.setProperty('--land-opacity', next.opacity.toFixed(3))
      })
      // The hero laptop leans back, then stands up as the visitor starts scrolling.
      const open = Math.min(1, scroll / Math.max(1, height * 0.45))
      preview?.style.setProperty('--land-lid', ((1 - open) * 18).toFixed(2) + 'deg')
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
}
