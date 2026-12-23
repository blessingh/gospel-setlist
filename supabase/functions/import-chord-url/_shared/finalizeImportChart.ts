import { reflowSpacedChordLine } from './chordLineFromSpans.ts'
import { decodeHtmlEntities } from './htmlEntities.ts'
import { repairBrokenWtChordLine } from './scrapeChordRow.ts'

function shouldReflowChordRow(line: string): boolean {
  const t = line.trim()
  if (!t || /[\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]/.test(t)) return false
  if (/^\{[^}]+\}$/.test(t)) return false
  if (/^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|HOOK|INSTRUMENTAL|TAG|ENDING)(\s*\(\d+x?\))?$/i.test(t)) {
    return false
  }
  return /[A-G][#b]?(?:m7|maj7|m|maj|min|7|9|sus|add|\/)|[#b]?\d/i.test(t)
}

/** Last pass on scraped chart text before returning to the client. */
export function finalizeImportChart(rawChart: string): string {
  return decodeHtmlEntities(rawChart)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      if (!shouldReflowChordRow(line)) return line
      const repaired = repairBrokenWtChordLine(line)
      return reflowSpacedChordLine(repaired)
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()
}