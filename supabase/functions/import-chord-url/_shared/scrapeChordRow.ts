/** Match src/lib/chords/scrapeChordRow.ts (edge bundle). */

import { IMPORT_CHORD_TOKEN_RE, normalizeWtChordSymbol } from './importChordTokens.ts'

function isChordToken(t: string): boolean {
  IMPORT_CHORD_TOKEN_RE.lastIndex = 0
  return IMPORT_CHORD_TOKEN_RE.test(t)
}

function isLetterScrapeToken(token: string): boolean {
  const t = token.trim()
  if (/^em$/i.test(t)) return true
  if (/^[A-Ga-g]$/.test(t)) return true
  return false
}

function isWeakScrapeToken(token: string): boolean {
  const t = token.trim()
  if (isLetterScrapeToken(t)) return true
  if (/^am$/i.test(t)) return true
  if (/^ab$/i.test(t)) return true
  return false
}

function expandLine(line: string): string {
  return line.replace(/\b([A-G][#b]?m)(D7|C7|G7|A7|B7|E7|F7)\b/gi, '$1 $2')
}

export function repairBrokenWtChordTokens(tokens: string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!
    const root = t.match(/^([A-G][#b]?)$/i)
    if (root) {
      if (
        tokens[i + 1] === 'a' &&
        tokens[i + 2] === 'd' &&
        tokens[i + 3] === 'd'
      ) {
        const digit = tokens[i + 4]
        if (digit === '4' || digit === '2') {
          out.push(`${normalizeWtChordSymbol(root[1]!)}add${digit}`)
          i += 4
          continue
        }
        out.push(`${normalizeWtChordSymbol(root[1]!)}add4`)
        i += 3
        continue
      }
      if (tokens[i + 1] === '2' && /^[A-G][#b]?$/i.test(t)) {
        out.push(normalizeWtChordSymbol(t + '2'))
        i += 1
        continue
      }
    }
    out.push(normalizeWtChordSymbol(t))
  }
  return out
}

export function repairBrokenWtChordLine(line: string): string {
  const trimmed = line.trim()
  if (!trimmed) return line
  const tokens = expandLine(trimmed).split(/\s+/).filter(Boolean)
  const repaired = repairBrokenWtChordTokens(tokens)
  return repaired.join(' ')
}