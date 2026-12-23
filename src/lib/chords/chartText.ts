import {
  CHART_SECTION_RULE_LINE,
  isChartSectionRuleLine,
  parsePlainSectionLabel,
} from './sectionLabels'
import { isChordLine } from './chordLineDetect'
import { shouldDropLyricLeakChordRow } from './lyricChordLeak'
import { normalizePastedChartText } from './pasteChartNormalize'

const SECTION_DIRECTIVE = /^\{start_of_\w+:\s*(.+?)\s*\}$/i
const END_DIRECTIVE = /^\{end_of_\w+\}$/i
const META_KEY = /^\{key:\s*[^}]+\}$/i
const META_STYLE = /^\{chord_style:\s*[^}]+\}$/i
const CHORD_ONLY = /^(\s*\[[^\]]+\]\s*)+$/
const INLINE_ONE_CHORD = /^\[([^\]]+)\](.+)$/

function stripBracketsKeepSpacing(line: string): string {
  return line.replace(/\[([^\]]+)\]/g, '$1')
}

function chordLineForStorage(raw: string): string {
  const trimmed = raw.trim()
  if (CHORD_ONLY.test(trimmed)) {
    return stripBracketsKeepSpacing(raw).replace(/\s+$/, '')
  }
  return raw.replace(/\s+$/, '')
}

/**
 * Worship chart for the editor: chord row, lyric row, section labels — no [brackets].
 */
export function chordproContentToChartText(content: string | null | undefined): string {
  const lines = (content ?? '').replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []

  for (const raw of lines) {
    const trimmed = raw.trim()

    if (!trimmed) {
      out.push('')
      continue
    }

    if (END_DIRECTIVE.test(trimmed) || META_KEY.test(trimmed) || META_STYLE.test(trimmed)) {
      continue
    }

    const section = trimmed.match(SECTION_DIRECTIVE)
    if (section) {
      out.push(section[1].trim())
      continue
    }

    if (CHORD_ONLY.test(trimmed)) {
      out.push(stripBracketsKeepSpacing(raw).replace(/\s+$/, ''))
      continue
    }

    if (isChordLine(trimmed)) {
      out.push(raw.replace(/\s+$/, ''))
      continue
    }

    const inlineOne = trimmed.match(INLINE_ONE_CHORD)
    if (inlineOne) {
      out.push(inlineOne[1].trim())
      out.push(inlineOne[2])
      continue
    }

    out.push(raw)
  }

  return out.join('\n').trimEnd()
}

export function parseChordStyleFromContent(
  content: string | null | undefined,
): 'number' | 'symbol' {
  const m = (content ?? '').match(/\{chord_style:\s*(symbol|number)\s*\}/i)
  if (m?.[1]?.toLowerCase() === 'symbol') return 'symbol'
  return 'number'
}

/**
 * Normalize editor chart text for DB storage (still named chordpro_content).
 * Chord rows stay space-aligned; metadata directives only for key + Nashville/symbol style.
 */
export function chartTextToStoredContent(
  raw: string,
  options: { key: string; chordStyle?: 'number' | 'symbol' } = { key: 'C' },
): string {
  const lines = normalizePastedChartText(raw).replace(/\r\n/g, '\n').split('\n')
  const out: string[] = [
    `{key: ${options.key}}`,
    `{chord_style: ${options.chordStyle ?? 'number'}}`,
    '',
  ]

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      out.push('')
      i += 1
      continue
    }

    if (isChartSectionRuleLine(trimmed)) {
      out.push(CHART_SECTION_RULE_LINE)
      i += 1
      continue
    }

    const sectionLabel = parsePlainSectionLabel(trimmed)
    if (sectionLabel) {
      out.push(sectionLabel)
      i += 1
      continue
    }

    if (isChordLine(trimmed) && shouldDropLyricLeakChordRow(trimmed, lines, i)) {
      i += 1
      continue
    }

    if (isChordLine(trimmed) && i + 1 < lines.length) {
      const next = lines[i + 1]
      const nextTrimmed = next.trim()
      if (
        nextTrimmed &&
        !isChordLine(nextTrimmed) &&
        !parsePlainSectionLabel(nextTrimmed) &&
        !isChartSectionRuleLine(nextTrimmed)
      ) {
        out.push(chordLineForStorage(line))
        out.push(next)
        i += 2
        continue
      }
    }

    out.push(trimmed)
    i += 1
  }

  return out.join('\n').trim()
}