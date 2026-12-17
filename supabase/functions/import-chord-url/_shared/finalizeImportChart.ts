import { reflowSpacedChordLine } from './chordLineFromSpans.ts'
import { decodeHtmlEntities } from './htmlEntities.ts'

function shouldReflowChordRow(line: string): boolean {
  const t = line.trim()
  if (!t || /[\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]/.test(t)) return false
  return /[A-G][#b]?(?:m|maj|min|7|9|sus|\/)|[#b]?\d/i.test(t)
}

/** Last pass on scraped chart text before returning to the client. */
export function finalizeImportChart(rawChart: string): string {
  return decodeHtmlEntities(rawChart)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) =>
      shouldReflowChordRow(line) ? reflowSpacedChordLine(line) : line,
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
}