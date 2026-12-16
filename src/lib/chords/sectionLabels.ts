/** Worship section titles (plain line or inside `{start_of_*: …}`). */
export const SECTION_LABEL_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|HOOK|INSTRUMENTAL|TAG|ENDING|SECTION\s*\d*|STANZA\s*\d*|END)(\s*\(\d+x?\))?$/i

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

export function parsePlainSectionLabel(trimmed: string): string | null {
  if (!SECTION_LABEL_LINE.test(trimmed)) return null
  return trimmed.replace(/\s+/g, ' ')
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