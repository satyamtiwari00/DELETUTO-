/** Scroll position in, curved entrance out. Pure and reversible: scrolling back replays it. */
export function curvedEntrance(top: number, viewportHeight: number, compact: boolean, documentTop = Infinity, maxScroll = Infinity, column = 0) {
  if (viewportHeight <= 0) return { y: 0, tilt: 0, scale: 1, opacity: 1 }
  const scroll = documentTop === Infinity ? 0 : documentTop - top
  const start = Math.min(viewportHeight, documentTop) - column * 0.04 * viewportHeight
  // Elements near the page end must still finish even when the page cannot scroll further.
  const end = Math.max(start - 0.38 * viewportHeight, documentTop - maxScroll)
  const position = documentTop === Infinity ? top : documentTop - scroll
  const progress = start > end ? Math.max(0, Math.min(1, (start - position) / (start - end))) : 1
  const left = (1 - progress) ** 3
  return {
    y: (compact ? 56 : 96) * left,
    tilt: (compact ? 22 : 30) * left,
    scale: 1 - (compact ? 0.1 : 0.15) * left,
    opacity: 1 - 0.9 * left,
  }
}
