import { Chord, ChordProParser, HtmlDivFormatter } from 'chordsheetjs'
import { parseDisplayLines } from './parseDisplayLines'
import { transposeLetterChordSymbol } from './chordSpelling'
import {
  expandGluedChordsInLine,
  repairChordToken,
} from './importChordSpelling'
import {
  CHORD_TOKEN_IN_LINE_RE,
  normalizeChordSymbolInput,
} from './chordSymbols'
import { normalizeCatalogKey } from './keys'
import {
  detectChordSymbolKey,
  parseChordProDocumentKey,
} from './transposeChartContent'
import { isChartSectionRuleLine, sectionLabelCssClass } from './sectionLabels'

const SECTION_RULE_HTML =
  '<div class="sheet-section-rule" role="presentation"></div>'
import { reflowSpacedChordLine } from './buildChordLineFromSpans'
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
    return transposeLetterChordSymbol(
      inChartKey.toString(),
      options.originalKey,
      options.userKey,
    )
  }
  return transposeLetterChordSymbol(
    chord.toString(),
    options.originalKey,
    options.userKey,
  )
}

/** Letter charts stored as symbols in the song’s original key. */
function transposeChordSymbol(chord: Chord, options: RenderOptions): string {
  return transposeLetterChordSymbol(
    chord.toString(),
    options.originalKey,
    options.userKey,
  )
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
  const trimmed = repairChordToken(token.trim())
  if (!trimmed) return token

  if (options.notation === 'letter') {
    return transposeLetterChordSymbol(
      trimmed,
      options.originalKey,
      options.userKey,
    )
  }

  const chord = Chord.parse(normalizeChordSymbolInput(trimmed))
  if (!chord) return token

  return chordInUserKey(chord, trimmed, options)
}

/** Map each chord token in a monospace chord line (space-padded). */
function transformChordLine(line: string, options: RenderOptions): string {
  const expanded = expandGluedChordsInLine(line)
  const re = new RegExp(CHORD_TOKEN_IN_LINE_RE.source, 'gi')
  const transformed = expanded.replace(re, (match) =>
    transformChordToken(match, options),
  )
  return reflowSpacedChordLine(transformed)
}

export function renderSongHtml(
  content: string | null | undefined,
  options: RenderOptions,
): string {
  const body = content ?? ''
  let source = body
  let opts = options

  if (options.notation === 'letter') {
    const docKey = parseChordProDocumentKey(body)
    const symbolKey =
      options.symbolKey ??
      (docKey && docKey === options.originalKey
        ? options.originalKey
        : detectChordSymbolKey(body, options.originalKey))
    const fromKey = normalizeCatalogKey(symbolKey ?? options.originalKey)
    opts = {
      ...options,
      originalKey: fromKey,
      userKey: options.userKey,
    }
  }

  const displayLines = parseDisplayLines(source)
  const parts: string[] = ['<div class="chord-sheet worship-sheet">']

  for (const item of displayLines) {
    switch (item.type) {
      case 'section': {
        const sectionClass = sectionLabelCssClass(item.label)
        parts.push(
          `<h3 class="${sectionClass}">${escapeHtml(item.label)}</h3>`,
        )
        break
      }
      case 'spacer': {
        if (item.size === 'section') {
          parts.push(SECTION_RULE_HTML)
        } else {
          parts.push(
            '<div class="sheet-spacer sheet-spacer--stanza" aria-hidden="true"></div>',
          )
        }
        break
      }
      case 'inline': {
        const chordproLine = item.chordproLine ?? ''
        if (!chordproLine.trim()) break
        const block = `{key: ${opts.notation === 'letter' ? opts.userKey : opts.originalKey}}\n${chordproLine}`
        const inlineSource = buildDisplaySource(block, opts)
        const song = new ChordProParser().parse(inlineSource)
        const inner = new HtmlDivFormatter().format(song)
        parts.push(`<div class="inline-chordpro">${inner}</div>`)
        break
      }
      case 'pair': {
        const chordLine = item.chordLine ?? ''
        const lyricLine = item.lyricLine ?? ''
        if (isChartSectionRuleLine(lyricLine.trim())) {
          parts.push(SECTION_RULE_HTML)
          break
        }
        if (
          chordLine.trim() &&
          lyricLine.trim() &&
          canUseWordColumnLayout(chordLine, lyricLine)
        ) {
          parts.push(
            buildWordColumnPairHtml(
              chordLine,
              lyricLine,
              escapeHtml,
              transformChordToken,
              opts,
            ),
          )
          break
        }

        parts.push('<div class="sheet-pair">')
        if (chordLine.trim()) {
          const chords = transformChordLine(chordLine, opts)
          parts.push(
            `<pre class="chord-line" aria-hidden="true">${escapeHtml(chords)}</pre>`,
          )
        }
        if (lyricLine.trim()) {
          parts.push(`<p class="lyric-line">${escapeHtml(lyricLine)}</p>`)
        }
        parts.push('</div>')
        break
      }
      default:
        break
    }
  }

  parts.push('</div>')
  return parts.join('')
}