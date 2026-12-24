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
    const story = root.querySelector<HTMLElement>('.land-story')
    const storyStage = story?.querySelector<HTMLElement>('.land-story-stage')
    const storyNodes = Array.from(story?.querySelectorAll<HTMLElement>('.land-story-node') ?? [])
    const storyCards = Array.from(story?.querySelectorAll<HTMLElement>('.land-story-cards li') ?? [])
    const storyIndex = story?.querySelector<HTMLElement>('.land-story-index')
    const storyQuery = window.matchMedia('(min-height: 620px)')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let dirty = true
    let height = 0
    let maxScroll = 0
    let sectionTops: {id:string;top:number}[] = []
    let storyTop = 0
    let storyTravel = 0
    let boxes: { top: number; column: number }[] = []

    const update = () => {
      frame = 0
      if (dirty) {
        if (story) {
          if (!motion.matches && storyQuery.matches) story.dataset.enhanced = 'true'
          else delete story.dataset.enhanced
          storyTop = pageTop(story)
          storyTravel = story.offsetHeight - (storyStage?.offsetHeight ?? 0)
        }
        height = viewport?.offsetHeight || window.innerHeight
        maxScroll = document.documentElement.scrollHeight - window.innerHeight
        sectionTops = sections.map(el => ({id:el.id, top:pageTop(el)}))
        boxes = items.map(item => ({ top: pageTop(item), column: Math.round(item.offsetLeft / Math.max(1, item.offsetWidth)) % 5 }))
        dirty = false
      }
      const scroll = Math.max(0, window.scrollY)
      const selected = sectionTops.filter(section => section.top <= scroll + height * .35).at(-1)?.id ?? "main-content"
      setActiveSection(selected)
      if (story?.dataset.enhanced === 'true') {
        const p = Math.max(0, Math.min(1, (scroll + 64 - storyTop) / Math.max(1, storyTravel)))
        const chapter = Math.min(storyCards.length - 1, Math.floor(p * storyCards.length))
        const bend = (1 - p) ** 2
        story.style.setProperty('--story-progress', (p * 100).toFixed(2) + '%')
        story.style.setProperty('--story-curve-opacity', bend.toFixed(3))
        if (storyIndex && storyIndex.textContent !== String(chapter + 1).padStart(2, '0')) storyIndex.textContent = String(chapter + 1).padStart(2, '0')
        storyNodes.forEach((node, i) => {
          const x = (i - 2) / 2
          node.style.setProperty('--node-y', (bend * (1 - x * x) * (mobile.matches ? 35 : 64)).toFixed(1) + 'px')
          node.style.setProperty('--node-angle', (bend * -x * 19).toFixed(2) + 'deg')
          node.dataset.active = String(i === chapter)
        })
        storyCards.forEach((card, i) => {
          card.dataset.active = String(i === chapter)
          const rel = i - chapter
          card.style.setProperty('--chapter-x', (Math.max(-1, Math.min(1, rel)) * (mobile.matches ? 40 : 68)) + 'px')
          card.style.setProperty('--chapter-y', (rel === 0 ? 0 : 20) + 'px')
          card.style.setProperty('--chapter-angle', (Math.max(-1, Math.min(1, rel)) * 7) + 'deg')
        })
      }
      if (motion.matches) {
        items.forEach(item => ["--land-y","--land-tilt","--land-scale","--land-opacity"].forEach(name => item.style.removeProperty(name)))
        for (const name of ["--hero-travel","--hero-tilt","--hero-scale","--hero-dither"]) root.style.removeProperty(name)
        return
      }
      const travel = Math.max(0, Math.min(1, scroll / Math.max(height * .9, 1)))
      root.style.setProperty("--hero-travel", (-Math.sin(travel * Math.PI / 2) * (mobile.matches ? 12 : 54)).toFixed(1)+"px")
      root.style.setProperty("--hero-tilt", (travel * (mobile.matches ? 3 : 13)).toFixed(2)+"deg")
      root.style.setProperty("--hero-scale", (1 + Math.sin(travel * Math.PI) * (mobile.matches ? .015 : .085)).toFixed(3))
      root.style.setProperty("--hero-dither", (travel * 65).toFixed(1)+"%")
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
    storyQuery.addEventListener?.('change', invalidate)
    schedule()
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', invalidate)
      motion.removeEventListener?.('change', invalidate)
      storyQuery.removeEventListener?.('change', invalidate)
    }
  }, [landing])
  return activeSection
}
