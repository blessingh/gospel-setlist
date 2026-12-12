import { Chord } from 'chordsheetjs'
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

  const chord = Chord.parse(trimmed)
  if (!chord) return token

  const contextKey = resolveTransposeToKey(fromKey, toKey)
  const delta = semitonesBetween(fromKey, toKey)

  try {
    if (delta === 0) {
      return chord.normalize(contextKey).toString()
    }
    return chord.transpose(delta).normalize(contextKey).toString()
  } catch {
    return trimmed
  }
}