import { describe, expect, it } from 'vitest'
import { evaluateVideo, videoFileError, VIDEO_LIMIT_BYTES } from '../src/lib/videoCheck'

describe('educational video check', () => {
  it('uses the existing inclusive duration limits without rounding to pass', () => {
    for (const value of [25, 30, 35]) expect(evaluateVideo(value, 90, 160)?.durationOk).toBe(true)
    for (const value of [24.999, 35.001]) expect(evaluateVideo(value, 90, 160)?.durationOk).toBe(false)
  })
  it('reports square and landscape distinctly from vertical', () => {
    expect(evaluateVideo(30, 90, 160)).toMatchObject({ vertical: true, orientation: 'Vertical' })
    expect(evaluateVideo(30, 90, 90)).toMatchObject({ vertical: false, orientation: 'Square' })
    expect(evaluateVideo(30, 160, 90)).toMatchObject({ vertical: false, orientation: 'Landscape' })
  })
  it('rejects unknown, audio-only or invalid metadata', () => {
    for (const duration of [0, -1, Infinity, NaN]) expect(evaluateVideo(duration, 90, 160)).toBeNull()
    expect(evaluateVideo(30, 0, 0)).toBeNull()
  })
  it('bounds file selection and handles filenames from systems that omit MIME', () => {
    expect(videoFileError({ name: 'clip.MP4', type: '', size: VIDEO_LIMIT_BYTES })).toBeNull()
    expect(videoFileError({ name: 'clip.webm', type: 'video/webm', size: 100 })).toBeNull()
    expect(videoFileError({ name: 'clip.mp4', type: 'video/mp4', size: VIDEO_LIMIT_BYTES + 1 })).toMatch(/64 MB/)
    expect(videoFileError({ name: 'clip.mp4', type: 'video/mp4', size: 0 })).toMatch(/empty/)
    expect(videoFileError({ name: 'notes.txt', type: 'text/plain', size: 100 })).toMatch(/MP4 or WebM/)
  })
})
