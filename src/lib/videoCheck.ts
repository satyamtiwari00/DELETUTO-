export const VIDEO_CHALLENGE_ID = 'educational-reel-mission'
export const MIN_VIDEO_SECONDS = 25
export const MAX_VIDEO_SECONDS = 35
export const VIDEO_LIMIT_BYTES = 64 * 1024 * 1024
export const VIDEO_ACCEPT = 'video/mp4,video/webm,.mp4,.webm'

export function videoFileError(file: Pick<File, 'size' | 'name' | 'type'>) {
  if (!file.size) return 'This file is empty. Select your exported video.'
  if (file.size > VIDEO_LIMIT_BYTES) return 'Choose a video up to 64 MB. Export a smaller copy, then try again.'
  if (!/\.(mp4|webm)$/i.test(file.name) && !/^video\/(mp4|webm)$/i.test(file.type)) {
    return 'Choose an MP4 or WebM video.'
  }
  return null
}

export function evaluateVideo(duration: number, width: number, height: number) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    return null
  }
  const durationOk = duration >= MIN_VIDEO_SECONDS && duration <= MAX_VIDEO_SECONDS
  const vertical = height > width
  const orientation = vertical ? 'Vertical' : height === width ? 'Square' : 'Landscape'
  return { seconds: duration, durationOk, width, height, vertical, orientation }
}

export async function readVideo(file: File, signal: AbortSignal): Promise<NonNullable<ReturnType<typeof evaluateVideo>>> {
  const error = videoFileError(file)
  if (error) throw new Error(error)
  signal.throwIfAborted()
  // Verify a local container signature so a renamed playlist/document cannot be interpreted as media.
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const mp4 = bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70
  const webm = bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3
  if (!mp4 && !webm) throw new Error('This is not a readable MP4 or WebM export.')
  signal.throwIfAborted()

  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    let finished = false
    let timeout: number
    const cleanup = () => {
      if (finished) return
      finished = true
      window.clearTimeout(timeout)
      signal.removeEventListener('abort', cancel)
      video.removeEventListener('loadedmetadata', loaded)
      video.removeEventListener('error', failed)
      video.removeAttribute('src')
      URL.revokeObjectURL(url)
      video.load()
    }
    const cancel = () => { cleanup(); reject(new DOMException('Video check cancelled.', 'AbortError')) }
    const failed = () => {
      cleanup()
      reject(new Error('This browser could not read the video. Try exporting as MP4 (H.264) or WebM (VP8/VP9).'))
    }
    const loaded = () => {
      const result = evaluateVideo(video.duration, video.videoWidth, video.videoHeight)
      if (!result) return failed()
      cleanup()
      resolve(result)
    }
    video.preload = 'metadata'
    video.addEventListener('loadedmetadata', loaded)
    video.addEventListener('error', failed)
    signal.addEventListener('abort', cancel, { once: true })
    timeout = window.setTimeout(() => {
      cleanup()
      reject(new Error('Reading this video took too long. Try exporting a smaller copy.'))
    }, 8000)
    video.src = url
  })
}
