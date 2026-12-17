import { Chord } from 'chordsheetjs'
import { normalizeChordSymbolInput } from './chordSymbols'
import {
  resolveTransposeToKey,
  semitonesBetween,
} from './keys'

function isNashvilleToken(text: string): boolean {
  return /^[#b]?\d/.test(text.trim())
}

/**
 * Transpose a letter chord and spell it for the destination key (Cm not B#m).
 */
export function transposeLetterChordSymbol(
  token: string,
  fromKey: string,
  toKey: string,
): string {
  const trimmed = token.trim()
  if (!trimmed || isNashvilleToken(trimmed)) return token

  const parsedSymbol = normalizeChordSymbolInput(trimmed)
  const chord = Chord.parse(parsedSymbol)
  if (!chord) return token

  const contextKey = resolveTransposeToKey(fromKey, toKey)
  const delta = semitonesBetween(fromKey, toKey)

  try {
    if (delta === 0) {
      /* Keep editor/import spelling (Dadd9, Asus2/C#) — normalize() breaks column alignment. */
      return trimmed
    }
    return chord.transpose(delta).normalize(contextKey).toString()
  } catch {
    return trimmed
  }
}