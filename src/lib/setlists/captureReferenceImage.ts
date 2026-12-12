import { toBlob } from 'html-to-image'

export async function captureReferenceImagePng(
  element: HTMLElement,
): Promise<Blob> {
  const blob = await toBlob(element, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: '#f8fafc',
  })
  if (!blob) {
    throw new Error('Could not create image')
  }
  return blob
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export async function shareReferenceImagePng(
  blob: Blob,
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], 'worship-setlist.png', { type: 'image/png' })
  if (
    typeof navigator !== 'undefined' &&
    'share' in navigator &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    // Image only — title/text become WhatsApp captions when combined with files.
    await navigator.share({ files: [file] })
    return 'shared'
  }
  downloadBlob(blob, 'worship-setlist.png')
  return 'downloaded'
}