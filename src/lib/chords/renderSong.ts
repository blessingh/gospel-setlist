import { Chord, ChordProParser, HtmlDivFormatter } from 'chordsheetjs'
import { parseDisplayLines } from './parseDisplayLines'
import { semitonesBetween } from './keys'
import {
  detectChordSymbolKey,
  parseChordProDocumentKey,
  transposeChartBetweenKeys,
} from './transposeChartContent'
import {
  buildWordColumnPairHtml,
  canUseWordColumnLayout,
} from './wordColumnPairHtml'

export type NotationMode = 'number' | 'letter'

export interface RenderOptions {
  /** Song’s catalog / metadata key (Nashville tonic). */
  originalKey: string
  /** Key the stored symbols are written in; omit to auto-detect. */
  symbolKey?: string
  userKey: string
  notation: NotationMode
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function isNashvilleToken(text: string): boolean {
  return /^[#b]?\d/.test(text.trim())
}

function chordInUserKey(chord: Chord, tokenText: string, options: RenderOptions): string {
  if (options.notation !== 'letter') {
    return chord.toNumericString(options.originalKey) || chord.toString()
  }
  if (isNashvilleToken(tokenText.trim())) {
    const inChartKey = chord.toChordSymbol(options.originalKey)
    const delta = semitonesBetween(options.originalKey, options.userKey)
    if (delta === 0) {
      return inChartKey.toString()
    }
    return inChartKey.transpose(delta).toString()
  }
  const delta = semitonesBetween(options.originalKey, options.userKey)
  if (delta === 0) {
    return chord.toString()
  }
  return chord.transpose(delta).toString()
}

/** Letter charts stored as symbols in the song’s original key. */
function transposeChordSymbol(chord: Chord, options: RenderOptions): string {
  const delta = semitonesBetween(options.originalKey, options.userKey)
  if (delta === 0) {
    return chord.toString()
  }
  return chord.transpose(delta).toString()
}

function convertChordsForLetterDisplay(
  content: string,
  options: RenderOptions,
): string {
  return content.replace(/\[([^\]]+)\]/g, (_match, chordText: string) => {
    const chord = Chord.parse(chordText.trim())
    if (!chord) return `[${chordText}]`
    if (isNashvilleToken(chordText.trim())) {
      return `[${chordInUserKey(chord, chordText, options)}]`
    }
    return `[${transposeChordSymbol(chord, options)}]`
  })
}

function buildDisplaySource(content: string, options: RenderOptions): string {
  if (options.notation === 'number') {
    if (/^\{chord_style:\s*symbol\}/im.test(content)) {
      let body = content.replace(/\{chord_style:\s*number\}/gi, '{chord_style: symbol}')
      body = convertChordsForLetterDisplay(body, options)
      return body
    }
    if (content.includes('{chord_style:')) {
      return content
    }
    return `{chord_style: number}\n${content}`
  }

  let body = content.replace(/\{chord_style:\s*number\}/gi, '{chord_style: symbol}')
  if (!body.includes('{chord_style:')) {
    body = `{chord_style: symbol}\n${body}`
  }
  body = convertChordsForLetterDisplay(body, options)
  body = body.replace(/\{key:\s*[^}]+\}/i, `{key: ${options.userKey}}`)
  if (!body.includes('{key:')) {
    body = `{key: ${options.userKey}}\n${body}`
  }
  return body
}

function transformChordToken(token: string, options: RenderOptions): string {
  const trimmed = token.trim()
  if (!trimmed) return token

  const chord = Chord.parse(trimmed)
  if (!chord) return token

  return chordInUserKey(chord, trimmed, options)
}

/** Map each chord token in a monospace chord line (space-padded). */
function transformChordLine(line: string, options: RenderOptions): string {
  return line.replace(
    /[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?|[A-G][#b♯♭]?(?:m7|maj7|7|9|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?/gi,
    (match) => transformChordToken(match, options),
  )
}

export function renderSongHtml(content: string, options: RenderOptions): string {
  let source = content
  let opts = options

  if (options.notation === 'letter') {
    const docKey = parseChordProDocumentKey(content)
    const symbolKey =
      options.symbolKey ??
      (docKey && docKey === options.originalKey
        ? options.originalKey
        : detectChordSymbolKey(content, options.originalKey))
    if (symbolKey !== options.userKey) {
      source = transposeChartBetweenKeys(content, symbolKey, options.userKey)
    }
    opts = {
      ...options,
      originalKey: options.userKey,
      userKey: options.userKey,
    }
  }

  const displayLines = parseDisplayLines(source)
  const parts: string[] = ['<div class="chord-sheet worship-sheet">']

  for (const item of displayLines) {
    if (item.type === 'section') {
      parts.push(`<h3 class="label">${escapeHtml(item.label)}</h3>`)
      continue
    }

    if (item.type === 'inline') {
      const block = `{key: ${opts.notation === 'letter' ? opts.userKey : opts.originalKey}}\n${item.chordproLine}`
      const inlineSource = buildDisplaySource(block, opts)
      const song = new ChordProParser().parse(inlineSource)
      const inner = new HtmlDivFormatter().format(song)
      parts.push(`<div class="inline-chordpro">${inner}</div>`)
      continue
    }

    if (
      item.chordLine.trim() &&
      item.lyricLine.trim() &&
      canUseWordColumnLayout(item.chordLine, item.lyricLine)
    ) {
      parts.push(
        buildWordColumnPairHtml(
          item.chordLine,
          item.lyricLine,
          escapeHtml,
          transformChordToken,
          opts,
        ),
      )
      continue
    }

    parts.push('<div class="sheet-pair">')
    if (item.chordLine.trim()) {
      const chords = transformChordLine(item.chordLine, opts)
      parts.push(`<pre class="chord-line" aria-hidden="true">${escapeHtml(chords)}</pre>`)
    }
    if (item.lyricLine.trim()) {
      parts.push(`<p class="lyric-line">${escapeHtml(item.lyricLine)}</p>`)
    }
    parts.push('</div>')
  }

  parts.push('</div>')
  return parts.join('')
}