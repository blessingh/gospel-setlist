export type DisplaySection = {
  type: 'section'
  label: string
}

export type DisplayPair = {
  type: 'pair'
  chordLine: string
  lyricLine: string
}

export type DisplayInline = {
  type: 'inline'
  /** Original ChordPro line with multiple [chord] tags */
  chordproLine: string
}

/** Blank line(s) in source — stanza break vs larger section gap. */
export type DisplaySpacer = {
  type: 'spacer'
  size: 'stanza' | 'section'
}

export type DisplayLine =
  | DisplaySection
  | DisplayPair
  | DisplayInline
  | DisplaySpacer

const SECTION_DIRECTIVE = /^\{start_of_\w+:\s*(.+?)\s*\}$/i
const END_DIRECTIVE = /^\{end_of_\w+\}$/i
const META_DIRECTIVE = /^\{[^}]+\}$/

import {
  isChartSectionRuleLine,
  parsePlainSectionLabel,
} from './sectionLabels'
import { isChordLine } from './chordLineDetect'
import {
  chordLineLooksLikeLyricLeak,
  shouldDropLyricLeakChordRow,
} from './lyricChordLeak'
import { isGarbageScrapeChordRow } from './scrapeChordRow'

const CHORD_ONLY = /^(\s*\[[^\]]+\]\s*)+$/
const INLINE_ONE_CHORD = /^\[([^\]]+)\](.+)$/

function stripBracketsKeepSpacing(line: string): string {
  return line.replace(/\[([^\]]+)\]/g, '$1')
}

function isSectionLine(trimmed: string): string | null {
  const m = trimmed.match(SECTION_DIRECTIVE)
  return m ? m[1].trim() : null
}

function chordTagCount(line: string): number {
  return (line.match(/\[/g) || []).length
}

/**
 * Parses ChordPro / mixed worship text into chord-line + lyric-line pairs
 * so chords stay aligned above lyrics (fixed-width chord row).
 */
export function parseDisplayLines(
  chordproSource: string | null | undefined,
): DisplayLine[] {
  const lines = (chordproSource ?? '').replace(/\r\n/g, '\n').split('\n')
  const out: DisplayLine[] = []
  let i = 0

  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()

    if (!trimmed) {
      let blankRun = 0
      while (i < lines.length && !lines[i].trim()) {
        blankRun += 1
        i += 1
      }
      out.push({
        type: 'spacer',
        size: blankRun >= 2 ? 'section' : 'stanza',
      })
      continue
    }

    if (END_DIRECTIVE.test(trimmed)) {
      i += 1
      continue
    }

    if (isChartSectionRuleLine(trimmed)) {
      out.push({ type: 'spacer', size: 'section' })
      i += 1
      continue
    }

    const chordProSection = isSectionLine(trimmed)
    if (chordProSection) {
      out.push({ type: 'section', label: chordProSection })
      i += 1
      continue
    }

    const plainSection = parsePlainSectionLabel(trimmed)
    if (plainSection) {
      out.push({ type: 'section', label: plainSection })
      i += 1
      continue
    }

    if (META_DIRECTIVE.test(trimmed)) {
      i += 1
      continue
    }

    if (CHORD_ONLY.test(trimmed)) {
      const chordLine = stripBracketsKeepSpacing(raw)
      const nextRaw = lines[i + 1] ?? ''
      const nextTrimmed = nextRaw.trim()
      const nextIsChord =
        nextTrimmed && (CHORD_ONLY.test(nextTrimmed) || isChordLine(nextTrimmed))
      const nextIsStructural =
        !nextTrimmed ||
        END_DIRECTIVE.test(nextTrimmed) ||
        META_DIRECTIVE.test(nextTrimmed) ||
        isSectionLine(nextTrimmed) ||
        isChartSectionRuleLine(nextTrimmed)

      if (!nextIsChord && !nextIsStructural && nextTrimmed) {
        out.push({ type: 'pair', chordLine, lyricLine: nextRaw })
        i += 2
        continue
      }

      out.push({ type: 'pair', chordLine, lyricLine: '' })
      i += 1
      continue
    }

    if (isChordLine(trimmed) && shouldDropLyricLeakChordRow(trimmed, lines, i)) {
      i += 1
      continue
    }

    if (isChordLine(trimmed) && isGarbageScrapeChordRow(trimmed)) {
      i += 1
      continue
    }

    if (isChordLine(trimmed)) {
      const nextRaw = lines[i + 1] ?? ''
      const nextTrimmed = nextRaw.trim()
      const nextIsChordLine = nextTrimmed && isChordLine(nextTrimmed)
      const nextIsStructural =
        !nextTrimmed ||
        END_DIRECTIVE.test(nextTrimmed) ||
        META_DIRECTIVE.test(nextTrimmed) ||
        isSectionLine(nextTrimmed) ||
        parsePlainSectionLabel(nextTrimmed) != null ||
        isChartSectionRuleLine(nextTrimmed)

      if (!nextIsChordLine && !nextIsStructural && nextTrimmed) {
        if (chordLineLooksLikeLyricLeak(trimmed, nextTrimmed)) {
          out.push({ type: 'pair', chordLine: '', lyricLine: nextRaw })
        } else {
          out.push({
            type: 'pair',
            chordLine: raw.replace(/\s+$/, ''),
            lyricLine: nextRaw,
          })
        }
        i += 2
        continue
      }

      out.push({ type: 'pair', chordLine: raw.replace(/\s+$/, ''), lyricLine: '' })
      i += 1
      continue
    }

    if (chordTagCount(trimmed) > 1) {
      out.push({ type: 'inline', chordproLine: trimmed })
      i += 1
      continue
    }

    const inline = trimmed.match(INLINE_ONE_CHORD)
    if (inline) {
      out.push({
        type: 'pair',
        chordLine: inline[1].trim(),
        lyricLine: inline[2],
      })
      i += 1
      continue
    }

    if (isChartSectionRuleLine(trimmed)) {
      out.push({ type: 'spacer', size: 'section' })
    } else {
      out.push({ type: 'pair', chordLine: '', lyricLine: raw })
    }
    i += 1
  }

  return out
}