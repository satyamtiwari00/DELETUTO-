import { useEffect, type RefObject } from 'react'
import { curvedEntrance } from './parabolicScroll'

/** Blocks to animate: tall wrappers are opened up so their cards move one by one. */
function collect(parent: HTMLElement, limit: number, found: HTMLElement[]) {
  for (const child of Array.from(parent.children) as HTMLElement[]) {
    const style = getComputedStyle(child)
    // Never transform pinned or floating things, or anything that already has a transform of its own.
    if (style.position === 'fixed' || style.position === 'sticky' || child.tagName === 'DIALOG') continue
    if (child.offsetHeight > limit && child.children.length) collect(child, limit, found)
    else if (child.offsetHeight > 0 && style.display !== 'inline' && style.transform === 'none' && !child.querySelector('dialog, iframe')) found.push(child)
  }
  return found
}

function pageTop(element: HTMLElement) {
  let top = 0
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop
  return top
}

/** The landing page's curved entrance, for content below the first screen of workspace pages. */
export function useWorkspaceMotion(main: RefObject<HTMLElement | null>, route: string) {
  useEffect(() => {
    const root = main.current
    if (!root || !window.matchMedia || typeof MutationObserver === 'undefined') return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let dirty = true
    let items: { element: HTMLElement; top: number; column: number }[] = []
    const rest = (element: HTMLElement) => { element.style.transform = ''; element.style.opacity = '' }

    const update = () => {
      frame = 0
      const height = window.innerHeight
      if (dirty) {
        items.forEach(({ element }) => rest(element))
        items = motion.matches ? [] : collect(root, height * 0.6, [])
          .map(element => ({ element, top: pageTop(element), column: Math.round(element.offsetLeft / Math.max(1, element.offsetWidth)) % 4 }))
          // What is visible on arrival stays still and readable.
          .filter(item => item.top > height * 0.9)
        dirty = false
      }
      const scroll = Math.max(0, window.scrollY)
      const maxScroll = document.documentElement.scrollHeight - height
      items.forEach(({ element, top, column }) => {
        const next = curvedEntrance(top - scroll, height, mobile.matches, top, maxScroll, column)
        // At rest nothing is left behind, so menus and focus behave as before.
        if (next.y < 0.5 || element.contains(document.activeElement)) { rest(element); return }
        element.style.transform = `perspective(900px) translateY(${next.y.toFixed(1)}px) rotateX(${next.tilt.toFixed(2)}deg) scale(${next.scale.toFixed(4)})`
        element.style.opacity = next.opacity.toFixed(3)
      })
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    const invalidate = () => { dirty = true; schedule() }
    // Pages load lazily and lists filter, so re-measure when content changes.
    const mutations = new MutationObserver(invalidate)
    mutations.observe(root, { childList: true, subtree: true })
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(invalidate)
    sizes?.observe(root)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', invalidate)
    root.addEventListener('focusin', schedule)
    motion.addEventListener?.('change', invalidate)
    schedule()
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
      mutations.disconnect()
      sizes?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', invalidate)
      root.removeEventListener('focusin', schedule)
      motion.removeEventListener?.('change', invalidate)
      items.forEach(({ element }) => rest(element))
    }
  }, [main, route])
}
