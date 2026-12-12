import { chartTextToStoredContent } from './chartText'

export { isChordLine } from './chordLineDetect'

/** @deprecated Use `chartTextToStoredContent` from `./chartText`. */
export function twoLineToChordPro(
  raw: string,
  options: { key: string; chordStyle?: 'number' | 'symbol' } = { key: 'C' },
): string {
  return chartTextToStoredContent(raw, options)
}

/** Keep `{key: …}` in stored ChordPro aligned with the song’s original key. */
export function setChordProDocumentKey(content: string, key: string): string {
  const trimmed = content.replace(/\r\n/g, '\n').trim()
  if (!trimmed) {
    return `{key: ${key}}\n`
  }
  if (/\{key:\s*[^}]+\}/i.test(trimmed)) {
    return trimmed.replace(/\{key:\s*[^}]+\}/i, `{key: ${key}}`)
  }
  return `{key: ${key}}\n${trimmed}\n`
}