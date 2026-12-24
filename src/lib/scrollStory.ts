const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smoothstep = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x) }

/** Time-based easing rather than per-frame velocity. Stable at 30/60/120Hz. */
export function easeStoryProgress(current: number, target: number, deltaMs: number) {
  if (Math.abs(target - current) < .0008) return target
  return current + (target - current) * (1 - Math.exp(-Math.max(1, Math.min(48, deltaMs)) / 105))
}

/** Keep the chapter indicator from chattering when the scroll stops near a boundary. */
export function storyChapter(progress: number, previous: number, count = 5) {
  const phase = clamp01(progress) * count
  const guess = Math.min(count - 1, Math.floor(phase))
  if (previous < 0) return guess
  if (guess > previous && phase < previous + 1.055) return previous
  if (guess < previous && phase > previous - .055) return previous
  return guess
}

/** Most of a chapter is held completely still. Only its boundary blends. */
export function storyCardMotion(progress: number, index: number, count = 5) {
  const phase = clamp01(progress) * count
  const edge = .15
  const enter = index === 0 ? 1 : smoothstep((phase - index + edge) / (edge * 2))
  const leave = index === count - 1 ? 1 : 1 - smoothstep((phase - index - 1 + edge) / (edge * 2))
  return { opacity: enter * leave, y: 14 * (1 - enter) - 14 * (1 - leave) }
}
