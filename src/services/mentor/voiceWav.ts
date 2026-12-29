/** Resample locally: fixed length mono PCM WAV, no metadata or raw video. */
export function encodeVoiceWav(samples: Float32Array, sampleRate: number) {
  const count = Math.min(16000 * 20, Math.floor(samples.length * 16000 / sampleRate))
  const buffer = new ArrayBuffer(44 + count * 2)
  const view = new DataView(buffer)
  const tag = (offset: number, value: string) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  tag(0, 'RIFF'); view.setUint32(4, buffer.byteLength - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  tag(36, 'data'); view.setUint32(40, count * 2, true)
  for (let i = 0; i < count; i++) {
    const left = Math.floor(i * sampleRate / 16000)
    const right = Math.max(left + 1, Math.min(samples.length, Math.floor((i + 1) * sampleRate / 16000)))
    let sum = 0
    for (let j = left; j < right; j++) sum += samples[j]
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (right - left))) * 32767, true)
  }
  return buffer
}

