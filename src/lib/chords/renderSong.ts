import { Chord, ChordProParser, HtmlDivFormatter } from 'chordsheetjs'
import { parseDisplayLines } from './parseDisplayLines'
import { semitonesBetween } from './keys'
import {
  buildWordColumnPairHtml,
  canUseWordColumnLayout,
} from './wordColumnPairHtml'

export type NotationMode = 'number' | 'letter'

export interface RenderOptions {
  originalKey: string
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

function chordInUserKey(chord: Chord, options: RenderOptions): string {
  if (options.notation !== 'letter') {
    return chord.toNumericString(options.originalKey) || chord.toString()
  }
  if (isNashvilleToken(chord.toString())) {
    return chord.toChordSymbol(options.userKey).toString()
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
    if (isNashvilleToken(chordText)) {
      return `[${chord.toChordSymbol(options.userKey).toString()}]`
    }
    return `[${transposeChordSymbol(chord, options)}]`
  })
}

function buildDisplaySource(content: string, options: RenderOptions): string {
  if (options.notation === 'number') {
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

  return chordInUserKey(chord, options)
}

/** Map each chord token in a monospace chord line (space-padded). */
function transformChordLine(line: string, options: RenderOptions): string {
  return line.replace(
    /[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?|[A-G][#b♯♭]?(?:m7|maj7|7|9|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?/gi,
    (match) => transformChordToken(match, options),
  )
}

export function renderSongHtml(content: string, options: RenderOptions): string {
  const displayLines = parseDisplayLines(content)
  const parts: string[] = ['<div class="chord-sheet worship-sheet">']

  for (const item of displayLines) {
    if (item.type === 'section') {
      parts.push(`<h3 class="label">${escapeHtml(item.label)}</h3>`)
      continue
    }

    if (item.type === 'inline') {
      const block = `{key: ${options.notation === 'letter' ? options.userKey : options.originalKey}}\n${item.chordproLine}`
      const inlineSource = buildDisplaySource(block, options)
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
          options,
        ),
      )
      continue
    }

    parts.push('<div class="sheet-pair">')
    if (item.chordLine.trim()) {
      const chords = transformChordLine(item.chordLine, options)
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