/** Remove shadows by comparing each pixel with its local background. */
export function thresholdOcrPhoto(pixels: Uint8ClampedArray, width: number, height: number) {
  const stride = width + 1
  const summed = new Uint32Array(stride * (height + 1))
  const gray = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) {
    let row = 0
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const p = i * 4
      gray[i] = Math.round(pixels[p]! * 0.299 + pixels[p + 1]! * 0.587 + pixels[p + 2]! * 0.114)
      row += gray[i]!
      summed[(y + 1) * stride + x + 1] = summed[y * stride + x + 1]! + row
    }
  }

  const radius = Math.max(12, Math.round(width / 60))
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - radius) * stride
    const bottom = Math.min(height, y + radius + 1) * stride
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - radius)
      const right = Math.min(width, x + radius + 1)
      const area = (right - left) * ((bottom - top) / stride)
      const sum = summed[bottom + right]! - summed[top + right]! -
        summed[bottom + left]! + summed[top + left]!
      const value = sum / area - gray[y * width + x]! > 27 ? 0 : 255
      const p = (y * width + x) * 4
      pixels[p] = pixels[p + 1] = pixels[p + 2] = value
    }
  }
}

export async function prepareOcrPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(2, 2200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return file
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    thresholdOcrPhoto(image.data, canvas.width, canvas.height)
    ctx.putImageData(image, 0, 0)
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    return png ? new File([png], 'ocr-photo.png', { type: 'image/png' }) : file
  } finally {
    bitmap.close()
  }
}
