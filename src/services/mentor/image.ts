// Leave room for the conversation and challenge in the 64 KB request.
export async function prepareMentorImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw new Error('Choose a JPG, PNG or WebP up to 10 MB.')
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    for (let edge = Math.min(1280, Math.max(bitmap.width, bitmap.height)); edge >= 1; edge = Math.floor(edge * .77)) {
      const scale = edge / Math.max(bitmap.width, bitmap.height)
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const jpeg = canvas.toDataURL('image/jpeg', .8)
      if (jpeg.length <= 44000) return jpeg
    }
    throw new Error('Try cropping the image.')
  } finally {
    bitmap.close()
  }
}
