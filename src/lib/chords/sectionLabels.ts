/** Worship section titles (plain line or inside `{start_of_*: …}`). */
export const SECTION_LABEL_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS\s*\d*|HALF-?CHORUS|BRIDGE\s*\d*|PRE-?CHORUS\s*\d*|HOOK|INSTRUMENTAL|TAG|ENDING|SECTION\s*\d*|STANZA\s*\d*|END|REPEAT\s+CHORUS|REPEAT\s+PRE-?CHORUS\s*\d*)(\s*\(\d+x?\))?\s*:?\s*$/i

/** Editor / import line → dashed section break in the chart preview (like tamilchristiansongs &lt;p&gt; gaps). */
export const CHART_SECTION_RULE_LINE = '---'

export function isChartSectionRuleLine(trimmed: string): boolean {
  return /^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed) || /^_{3,}$/.test(trimmed)
}

/** Turn extra blank lines (URL import) into `---` section rules for editor + preview. */
export function ensureChartSectionRules(raw: string): string {
  const lines = raw.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []

  const pushRule = () => {
    if (out.length > 0 && out[out.length - 1] !== CHART_SECTION_RULE_LINE) {
      out.push(CHART_SECTION_RULE_LINE)
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const trimmed = line.trim()

    if (isChartSectionRuleLine(trimmed)) {
      pushRule()
      continue
    }

    if (!trimmed) {
      let run = 0
      while (i < lines.length && !lines[i]!.trim()) {
        run += 1
        i += 1
      }
      i -= 1
      if (run >= 2) pushRule()
      else if (run === 1) out.push('')
      continue
    }

    out.push(line)
  }

  return out.join('\n').trimEnd()
}

/**
 * OCR often reads styled “VERSE 1” / “Chorus 1” as chord-like tokens (`e`, `E`, `C`, `1`).
 */
function parseMangledOcrSectionLabel(trimmed: string): string | null {
  const t = trimmed.replace(/\s+/g, ' ').trim()
  if (!t || lineContainsLyricScript(t)) return null

  const verse = t.match(/^(?:[Vv]\s*)?(?:[Ee]\s+){2,}(\d+)\s*$/)
  if (verse) return `VERSE ${verse[1]}`

  const chorus = t.match(/^[Cc]\s+(\d{1,2})\s*$/)
  if (chorus) return `CHORUS ${chorus[1]}`

  const lettersOnly = t.replace(/\s/g, '')
  if (/^chorus\d{1,2}$/i.test(lettersOnly)) {
    const n = lettersOnly.match(/\d{1,2}/)![0]
    return `CHORUS ${n}`
  }
  if (/^verse\d{1,2}$/i.test(lettersOnly)) {
    const n = lettersOnly.match(/\d{1,2}/)![0]
    return `VERSE ${n}`
  }

  if (/^versel$/i.test(lettersOnly)) return 'VERSE 1'

  return null
}

function lineContainsLyricScript(line: string): boolean {
  return /[\u0B80-\u0BFF\u0900-\u097F\u0C80-\u0CFF]/.test(line)
}

export function parsePlainSectionLabel(trimmed: string): string | null {
  const t = trimmed.replace(/\s+/g, ' ').replace(/:+\s*$/, '').trim()
  if (SECTION_LABEL_LINE.test(t)) {
    const upper = t.toUpperCase()
    const num = upper.match(/\d+/)?.[0]
    if (upper.startsWith('VERSE') && num) return `VERSE ${num}`
    if (upper.startsWith('CHORUS') && num) return `CHORUS ${num}`
    if (upper.startsWith('BRIDGE') && num) return `BRIDGE ${num}`
    if (upper.startsWith('PRE-CHORUS') && num) return `PRE-CHORUS ${num}`
    if (upper.startsWith('PRECHORUS') && num) return `PRE-CHORUS ${num}`
    return upper.replace(/\s+/g, ' ')
  }
  return parseMangledOcrSectionLabel(t)
}

/** Fix OCR section headers stored as pseudo–chord rows in chart text. */
export function repairSectionLabelLinesInChart(chart: string): string {
  return chart
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      const label = parsePlainSectionLabel(line.trim())
      return label ?? line
    })
    .join('\n')
}

export function sectionLabelCssClass(label: string): string {
  const u = label.toUpperCase()
  if (u.includes('CHORUS') || u.includes('HOOK')) return 'label label--chorus'
  if (u.includes('VERSE') || u.includes('STANZA')) return 'label label--verse'
  if (u.includes('BRIDGE')) return 'label label--bridge'
  if (u.includes('INTRO') || u.includes('OUTRO') || u.includes('INSTRUMENTAL')) {
    return 'label label--intro'
  }
  return 'label'
}