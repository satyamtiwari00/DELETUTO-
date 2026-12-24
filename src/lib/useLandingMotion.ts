import { useEffect, useState, type RefObject } from 'react'
import { curvedEntrance } from './parabolicScroll'
import { easeStoryProgress, storyChapter, storyCardMotion } from './scrollStory'

const TARGETS = '.land-reveal-content > :not(.land-loop,.land-domain-grid,.land-evidence,.draft-example), .land-domain-grid article, .land-evidence article'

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
    const preview = root.querySelector<HTMLElement>('.land-preview')
    const story = root.querySelector<HTMLElement>('.land-story')
    const storyStage = story?.querySelector<HTMLElement>('.land-story-stage')
    const storyNodes = Array.from(story?.querySelectorAll<HTMLElement>('.land-story-node') ?? [])
    const storyCards = Array.from(story?.querySelectorAll<HTMLElement>('.land-story-cards li') ?? [])
    const storyIndex = story?.querySelector<HTMLElement>('.land-story-index')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let dirty = true
    let height = 0
    let width = 0
    let maxScroll = 0
    let sectionTops: {id:string;top:number}[] = []
    let storyTop = 0
    let storyTravel = 0
    let progress = -1
    let chapter = -1
    let lastFrameAt = 0
    let previousSection = ""
    let previousScroll = -1
    let previewTop = 0
    let previewTravel = 0
    let previewProgress = -1
    const lastStyles = new WeakMap<HTMLElement, Map<string, string>>()
    const setStyle = (el: HTMLElement, name: string, value: string) => {
      let previous = lastStyles.get(el)
      if (!previous) { previous = new Map(); lastStyles.set(el, previous) }
      if (previous.get(name) === value) return
      el.style.setProperty(name, value)
      previous.set(name, value)
    }
    let boxes: { top: number; column: number }[] = []

    const update = (now: number) => {
      frame = 0
      const relayout = dirty
      if (dirty) {
        previousScroll = -1
        height = viewport?.offsetHeight || window.innerHeight
        width = window.innerWidth
        if (story) {
          const enabled = !motion.matches && height >= 620
          if (enabled !== (story.dataset.enhanced === 'true')) {
            progress = -1
            chapter = -1
            if (enabled) story.dataset.enhanced = 'true'
            else delete story.dataset.enhanced
          }
          storyTop = pageTop(story)
          storyTravel = story.offsetHeight - (storyStage?.offsetHeight ?? 0)
        }
        previewTop = preview ? pageTop(preview) : 0
        previewTravel = Math.max(180, Math.min(height * .43, 360))
        maxScroll = document.documentElement.scrollHeight - window.innerHeight
        sectionTops = sections.map(el => ({id:el.id, top:pageTop(el)}))
        boxes = items.map(item => ({ top: pageTop(item), column: Math.round(item.offsetLeft / Math.max(1, item.offsetWidth)) % 5 }))
        dirty = false
      }
      const scroll = Math.max(0, window.scrollY)
      const selected = sectionTops.filter(section => section.top <= scroll + height * .35).at(-1)?.id ?? "main-content"
      if (selected !== previousSection) {
        previousSection = selected
        setActiveSection(selected)
      }
      const dt = lastFrameAt ? now - lastFrameAt : 16.67
      lastFrameAt = now
      if (story?.dataset.enhanced === 'true') {
        const target = Math.max(0, Math.min(1, (scroll + 64 - storyTop) / Math.max(1, storyTravel)))
        const before = progress
        // Outside the scene, settle immediately; never keep a hidden animation running.
        progress = progress < 0 || scroll + height < storyTop || scroll > storyTop + storyTravel + height
          ? target : easeStoryProgress(progress, target, dt)
        if (progress !== before || relayout) {
          const p = progress
          const selectedChapter = storyChapter(p, chapter, storyCards.length)
          const bend = (1 - p) ** 2
          setStyle(story, '--story-bend', bend.toFixed(4))
          setStyle(story, '--story-progress', p.toFixed(4))
          if (chapter !== selectedChapter) {
            chapter = selectedChapter
            if (storyIndex) storyIndex.textContent = String(chapter + 1).padStart(2, '0')
            storyNodes.forEach((node, i) => { node.dataset.active = String(i === chapter) })
            storyCards.forEach((card, i) => { card.dataset.active = String(i === chapter) })
          }
          storyCards.forEach((card, i) => {
            const {opacity, y} = storyCardMotion(p, i, storyCards.length)
            setStyle(card, '--chapter-opacity', opacity.toFixed(3))
            setStyle(card, '--chapter-y', y.toFixed(2) + 'px')
            const visible = opacity > .001
            if (card.dataset.visible !== String(visible)) card.dataset.visible = String(visible)
          })
        }
        if (progress !== target) schedule()
      }
      if (motion.matches) {
        items.forEach(item => ["--land-y","--land-tilt","--land-scale","--land-opacity"].forEach(name => item.style.removeProperty(name)))
        for (const name of ["--hero-travel","--hero-tilt","--hero-scale","--hero-dither"]) root.style.removeProperty(name)
        items.forEach(item => lastStyles.delete(item)); lastStyles.delete(root)
        if (preview) { for (const key of ["--lid-angle","--preview-reveal","--preview-wash"]) preview.style.removeProperty(key); lastStyles.delete(preview) }
        previewProgress = -1
        return
      }
      if (preview) {
        // Start with the headline visible and the laptop partly open. The physical
        // hinge moves only with scroll, and the draft becomes the revised example.
        const origin = Math.max(0, previewTop - height * .58)
        const target = Math.max(0, Math.min(1, (scroll - origin) / previewTravel))
        const old = previewProgress
        previewProgress = previewProgress < 0 || scroll > previewTop + height || scroll + height < previewTop
          ? target : easeStoryProgress(previewProgress, target, dt)
        if (old !== previewProgress || relayout) {
          const p = previewProgress
          const e = p * p * (3 - 2 * p)
          const blend = Math.max(0, Math.min(1, (p - .28) / .32))
          setStyle(preview, "--lid-angle", ((mobile.matches ? 18 : 27) * (1 - e)).toFixed(2) + "deg")
          setStyle(preview, "--preview-reveal", (blend * blend * (3 - 2 * blend)).toFixed(4))
          setStyle(preview, "--preview-wash", e.toFixed(4))
        }
        if (previewProgress !== target) schedule()
      }
      if (scroll === previousScroll) return
      previousScroll = scroll
      items.forEach((item, index) => {
        const { top, column } = boxes[index]
        const next = curvedEntrance(top - scroll, height, mobile.matches, top, maxScroll, column)
        setStyle(item, '--land-y', next.y.toFixed(1) + 'px')
        setStyle(item, '--land-tilt', next.tilt.toFixed(2) + 'deg')
        setStyle(item, '--land-scale', next.scale.toFixed(4))
        setStyle(item, '--land-opacity', next.opacity.toFixed(3))
      })
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    const invalidate = () => { dirty = true; schedule() }
    const onResize = () => {
      // Address bar movement changes innerHeight, not the stable small viewport.
      // Do not restart or remeasure the story for that change.
      if (width !== window.innerWidth || height !== (viewport?.offsetHeight || window.innerHeight)) invalidate()
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(invalidate)
    observer?.observe(root)
    void document.fonts?.ready.then(invalidate, () => {})
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', onResize)
    motion.addEventListener?.('change', invalidate)
    schedule()
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', onResize)
      motion.removeEventListener?.('change', invalidate)
    }
  }, [landing])
  return activeSection
}
