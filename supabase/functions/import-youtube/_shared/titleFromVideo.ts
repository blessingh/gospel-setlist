/** Split "Song - Artist | Channel" style YouTube titles into display title. */
export function splitYoutubeTitle(raw: string): {
  titleEn?: string
  titleTa?: string
} {
  let t = raw.trim()
  if (!t) return {}
  t = t.replace(/\s*[\|｜]\s*[^|｜]+$/, '').trim()
  t = t.replace(/\s*\(Official.*$/i, '').trim()
  t = t.replace(/\s*\[Official.*$/i, '').trim()
  t = t.replace(/\s*-\s*Lyrics.*$/i, '').trim()

  const hasTamil = /[\u0B80-\u0BFF]/.test(t)
  const hasLatin = /[A-Za-z]/.test(t)

  if (hasTamil && !hasLatin) {
    return { titleTa: t }
  }
  if (hasTamil && hasLatin) {
    const tamilPart = t.match(/[\u0B80-\u0BFF][\u0B80-\u0BFF\s.,'’\-]*/u)?.[0]?.trim()
    const latinPart = t
      .replace(/[\u0B80-\u0BFF]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return {
      titleTa: tamilPart || undefined,
      titleEn: latinPart || undefined,
    }
  }
  return { titleEn: t }
}