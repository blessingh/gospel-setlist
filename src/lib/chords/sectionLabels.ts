/** Worship section titles (plain line or inside `{start_of_*: …}`). */
export const SECTION_LABEL_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|HOOK|INSTRUMENTAL|TAG|ENDING|SECTION\s*\d*|STANZA\s*\d*|END)(\s*\(\d+x?\))?$/i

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