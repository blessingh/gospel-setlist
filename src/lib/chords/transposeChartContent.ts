import { Chord, Key } from 'chordsheetjs'
import { semitonesBetween, SONG_CATALOG_KEYS } from './keys'
import { isChordLine } from './twoLineToChordPro'
import { setChordProDocumentKey } from './twoLineToChordPro'

export const CHORD_TOKEN_IN_LINE =
  /[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?|[A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?/gi

function isNashvilleToken(text: string): boolean {
  return /^[#b]?\d/.test(text.trim())
}

function transposeToken(token: string, delta: number): string {
  if (delta === 0) return token
  const trimmed = token.trim()
  if (isNashvilleToken(trimmed)) return token
  const chord = Chord.parse(trimmed)
  if (!chord) return token
  return chord.transpose(delta).toString()
}

function transposePlainChordLine(line: string, delta: number): string {
  return line.replace(CHORD_TOKEN_IN_LINE, (match) => transposeToken(match, delta))
}

export function parseChordProDocumentKey(content: string): string | null {
  const m = content.match(/\{key:\s*([^}]+)\}/i)
  return m?.[1]?.trim() ?? null
}

/**
 * Move all letter/symbol chords when the chart’s original key changes.
 * Nashville numbers (1, 4, 5…) stay the same; only `{key:}` updates.
 */
export function transposeChartBetweenKeys(
  content: string,
  fromKey: string,
  toKey: string,
): string {
  const delta = semitonesBetween(fromKey, toKey)
  const normalized = content.replace(/\r\n/g, '\n')
  if (delta === 0) {
    return setChordProDocumentKey(normalized, toKey)
  }

  const lines = normalized.split('\n')
  const out = lines.map((line) => {
    const trimmed = line.trim()
    if (!trimmed) return line
    if (/^\{key:/i.test(trimmed)) {
      return `{key: ${toKey}}`
    }

    if (line.includes('[')) {
      return line.replace(/\[([^\]]+)\]/g, (_match, inner: string) => {
        const next = transposeToken(inner, delta)
        return `[${next}]`
      })
    }

    if (isChordLine(trimmed)) {
      return transposePlainChordLine(line, delta)
    }

    return line
  })

  return setChordProDocumentKey(out.join('\n'), toKey)
}

export function transposeTwoLineRaw(
  raw: string,
  fromKey: string,
  toKey: string,
): string {
  const delta = semitonesBetween(fromKey, toKey)
  if (delta === 0) return raw

  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      if (isChordLine(line.trim())) {
        return transposePlainChordLine(line, delta)
      }
      return line
    })
    .join('\n')
}

/** Align stored chords when `{key:}` in the file differs from the song metadata key. */
export function alignChartToOriginalKey(content: string, originalKey: string): string {
  const docKey = parseChordProDocumentKey(content)
  if (!docKey || docKey === originalKey) {
    return setChordProDocumentKey(content, originalKey)
  }
  return transposeChartBetweenKeys(content, docKey, originalKey)
}

function extractLetterChordTokens(content: string): string[] {
  const stripped = content.replace(/\{[^}]+\}/g, ' ')
  const tokens: string[] = []
  const re = new RegExp(CHORD_TOKEN_IN_LINE.source, 'gi')
  let match: RegExpExecArray | null
  while ((match = re.exec(stripped)) !== null) {
    const token = match[0]
    if (isNashvilleToken(token)) {
      if (Chord.parse(token)) tokens.push(token)
      continue
    }
    // Letter chords use uppercase roots; avoid matching lyrics (e.g. "e" in "line").
    if (!/^[A-G]/.test(token)) continue
    if (Chord.parse(token)) tokens.push(token)
  }
  return tokens
}

function scoreChordFitForKey(tokens: string[], candidate: string): number {
  const contextKey = Key.parse(candidate)
  if (!contextKey) return 0
  let score = 0
  for (const token of tokens) {
    const chord = Chord.parse(token)
    if (!chord?.root) continue
    if (chord.root.isDiatonicInContext(contextKey)) {
      score++
    }
  }
  return score
}

/** Another key fits symbols much better than `{key:}` / catalog key. */
function symbolKeyMisfitVsDoc(
  content: string,
  docKey: string,
  preferKeys: string[],
): string | null {
  const tokens = extractLetterChordTokens(content)
  if (tokens.length < 3) return null
  const best = inferChordBasisKeyBest(content, preferKeys)
  if (!best || best === docKey) return null
  const docScore = scoreChordFitForKey(tokens, docKey)
  const bestScore = scoreChordFitForKey(tokens, best)
  const margin = Math.max(2, Math.ceil(tokens.length * 0.2))
  return bestScore > docScore + margin ? best : null
}

function preferKeyOnTie(
  current: string,
  contender: string,
  preferKeys: string[],
): string {
  if (preferKeys.length === 0) return current
  const rank = (k: string) => {
    const i = preferKeys.indexOf(k)
    return i < 0 ? preferKeys.length + 1 : i
  }
  return rank(contender) < rank(current) ? contender : current
}

/** Best-matching key for letter chords (no confidence threshold). */
export function inferChordBasisKeyBest(
  content: string,
  preferKeys: string[] = [],
): string | null {
  const tokens = extractLetterChordTokens(content)
  if (tokens.length === 0) return null

  let bestKey: string | null = null
  let bestScore = 0

  for (const candidate of SONG_CATALOG_KEYS) {
    const score = scoreChordFitForKey(tokens, candidate)
    if (score > bestScore) {
      bestScore = score
      bestKey = candidate
    } else if (score === bestScore && score > 0 && bestKey) {
      bestKey = preferKeyOnTie(bestKey, candidate, preferKeys)
    }
  }

  return bestKey
}

/** Guess which key letter chords were written in (when metadata/{key:} may be wrong). */
export function inferChordBasisKey(content: string): string | null {
  const tokens = extractLetterChordTokens(content)
  if (tokens.length < 3) return null

  const docKey = parseChordProDocumentKey(content)
  const bestKey = inferChordBasisKeyBest(
    content,
    docKey ? [docKey] : [],
  )
  if (!bestKey) return null

  const bestScore = scoreChordFitForKey(tokens, bestKey)
  const threshold = Math.max(3, Math.ceil(tokens.length * 0.55))
  return bestScore >= threshold ? bestKey : null
}

/** Key the chart’s chord symbols are written in (transpose source). */
export function detectChordSymbolKey(content: string, chartKey: string): string {
  const tokens = extractLetterChordTokens(content)
  const docKey = parseChordProDocumentKey(content)
  const prefer = [docKey, chartKey].filter(Boolean) as string[]

  if (tokens.length === 0) {
    return docKey ?? chartKey
  }

  if (docKey && docKey === chartKey) {
    return symbolKeyMisfitVsDoc(content, docKey, prefer) ?? chartKey
  }

  const best = inferChordBasisKeyBest(content, prefer)
  if (best && docKey) {
    const bestScore = scoreChordFitForKey(tokens, best)
    const docScore = scoreChordFitForKey(tokens, docKey)
    if (bestScore > docScore) return best
    return docKey
  }
  return docKey ?? best ?? chartKey
}

/**
 * Normalize stored chart text for display when chord symbols and `{key:}` /
 * metadata disagree (common after changing original key without transposing).
 */
export function resolveSongChartForDisplay(
  content: string,
  originalKey: string,
): { content: string; chartKey: string; symbolKey: string } {
  const chartKey = originalKey
  const docKey = parseChordProDocumentKey(content)
  const preferKeys = [docKey, chartKey].filter(Boolean) as string[]

  if (docKey && docKey === chartKey) {
    const misfit = symbolKeyMisfitVsDoc(content, docKey, preferKeys)
    if (misfit) {
      return {
        content: transposeChartBetweenKeys(content, misfit, chartKey),
        chartKey,
        symbolKey: chartKey,
      }
    }
    return {
      content: setChordProDocumentKey(content, chartKey),
      chartKey,
      symbolKey: chartKey,
    }
  }

  const inferred = inferChordBasisKey(content)
  const bestKey = inferChordBasisKeyBest(content, preferKeys)

  const basisKey =
    inferred ??
    (bestKey && bestKey !== chartKey ? bestKey : null) ??
    (docKey && docKey !== chartKey ? docKey : null) ??
    chartKey

  if (basisKey !== chartKey) {
    const contentOut = transposeChartBetweenKeys(content, basisKey, chartKey)
    return {
      content: contentOut,
      chartKey,
      symbolKey: chartKey,
    }
  }

  const symbolKey = detectChordSymbolKey(content, chartKey)

  return {
    content: setChordProDocumentKey(content, chartKey),
    chartKey,
    symbolKey,
  }
}