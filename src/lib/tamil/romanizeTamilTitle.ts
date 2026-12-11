import Sanscript from '@indic-transliteration/sanscript'

const TAMIL_CHARS = /[\u0B80-\u0BFF]/

/** Worship-style title from Tamil when the slide has no English line. */
export function romanizeTamilTitle(tamil: string): string {
  const trimmed = tamil.trim()
  if (!trimmed || !TAMIL_CHARS.test(trimmed)) return trimmed

  const itrans = Sanscript.t(trimmed, 'tamil', 'itrans')
  return itrans
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase()
      return lower.charAt(0).toUpperCase() + lower.slice(1)
    })
    .join(' ')
}