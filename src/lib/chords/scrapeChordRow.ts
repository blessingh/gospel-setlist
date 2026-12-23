import { isChordLine, isChordToken } from './chordLineDetect'
import {
  expandGluedChordsInLine,
  normalizeWtChordSymbol,
} from './importChordSpelling'

function isLetterScrapeToken(token: string): boolean {
  const t = token.trim()
  if (/^em$/i.test(t)) return true
  if (/^[A-Ga-g]$/.test(t)) return true
  return false
}

function isWeakScrapeToken(token: string): boolean {
  const t = token.trim()
  // Uppercase roots (G, D, Ab, F#) are real chords, not lyric scrape.
  if (/^[A-G][#b♯♭]?$/.test(t)) return false
  if (/^[A-G][#b♯♭]?(?:m|maj|min|7|9|sus\d*|add\d*|dim|aug)\d*$/i.test(t)) {
    return false
  }
  if (isLetterScrapeToken(t)) return true
  if (/^am$/i.test(t)) return true
  if (/^ab$/i.test(t)) return true
  if (/^[a-g]m?$/i.test(t) && t.length <= 2) return true
  return false
}

function isValidChordSymbolToken(token: string): boolean {
  const raw = token.trim()
  if (/^[a-g]$/.test(raw)) return false
  if (/^em$/.test(raw)) return false
  const n = normalizeWtChordSymbol(raw)
  return isChordToken(n)
}

function hasStrongChordToken(tokens: string[]): boolean {
  return tokens.some((raw) => {
    const n = normalizeWtChordSymbol(raw)
    if (!isChordToken(n)) return false
    if (n.length >= 4) return true
    if (n.includes('/')) return true
    if (/^[A-G][#b♯♭]/.test(n)) return true
    return /(?:add|sus|maj7|m7|dim|aug|dbsus)\d*/i.test(n)
  })
}

/** Rows like `g e g f a g e am b` — lyric letters parsed as chords. */
export function isGarbageScrapeChordRow(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed || !isChordLine(trimmed)) return false
  const tokens = expandGluedChordsInLine(trimmed).split(/\s+/).filter(Boolean)
  if (tokens.length < 2) return false
  if (tokens.every((t) => isValidChordSymbolToken(t))) {
    return false
  }
  if (hasStrongChordToken(tokens)) return false
  const weak = tokens.filter(isWeakScrapeToken).length
  if (weak === tokens.length) return true
  if (tokens.length < 3) return false
  return weak / tokens.length >= 0.5
}

/** `Ab a d d` → `Abadd4`, stray `Gb` + `2` → `Gb2` (broken WT reflow). */
export function repairBrokenWtChordTokens(tokens: string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!
    const root = t.match(/^([A-G][#b♯♭]?)$/i)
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
      if (tokens[i + 1] === '2' && /^[A-G][#b♯♭]?$/i.test(t)) {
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
  if (!trimmed || !isChordLine(trimmed)) return line
  const tokens = expandGluedChordsInLine(trimmed).split(/\s+/).filter(Boolean)
  const repaired = repairBrokenWtChordTokens(tokens)
  if (repaired.join(' ') === tokens.join(' ')) return line
  return repaired.join(' ')
}