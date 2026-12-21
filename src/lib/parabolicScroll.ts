/** x changes linearly with scroll; y follows a quadratic curve. */
export function parabolicSectionOffset(top: number, viewportHeight: number, side: 1 | -1, compact: boolean) {
  const progress = viewportHeight > 0 ? Math.max(0, Math.min(1, (0.92 - top / viewportHeight) / 0.29)) : 1
  const remaining = 1 - progress
  return {
    x: side * (compact ? 12 : 24) * remaining,
    y: (compact ? 29 : 44) * remaining * remaining,
  }
}
