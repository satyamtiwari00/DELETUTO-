/** x changes linearly with scroll; y follows a quadratic curve. */
export function parabolicSectionOffset(top: number, viewportHeight: number, side: 1 | -1, compact: boolean, documentTop = Infinity) {
  const entry = Math.min(0.92 * viewportHeight, documentTop)
  const progress = viewportHeight > 0 ? Math.max(0, Math.min(1, (entry - top) / (0.29 * viewportHeight))) : 1
  const remaining = 1 - progress
  return {
    x: side * (compact ? 14 : 48) * remaining,
    y: (compact ? 32 : 60) * remaining * remaining,
    opacity: 1 - 0.12 * remaining * remaining,
  }
}

