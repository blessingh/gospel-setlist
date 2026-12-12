const SECTION_LINE =
  /^(INTRO|OUTRO|VERSE\s*\d*|CHORUS|BRIDGE|PRE-?CHORUS|HOOK|INSTRUMENTAL|SECTION\s*\d*|END)(\s*\(\d+x?\))?$/i

const NUMBER_CHORD =
  /^[#b]?\d+(?:m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[#b]?\d+)?$/i
const LETTER_CHORD =
  /^[A-G][#b♯♭]?(?:m7|maj7|7|9|11|13|m|maj|min|sus\d*|add\d*|dim|aug)?(?:\/[A-G][#b♯♭]?)?$/i

function isChordToken(t: string): boolean {
  return NUMBER_CHORD.test(t) || LETTER_CHORD.test(t)
}

export function isChordLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  const tokens = trimmed.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false
  return tokens.every(isChordToken)
}

/**
 * Converts worship-team "chord line then lyric line" paste format into ChordPro.
 * Section labels (INTRO, VERSE 1, …) become ChordPro section directives.
 */
export function twoLineToChordPro(
  raw: string,
  options: { key: string; chordStyle?: 'number' | 'symbol' } = { key: 'C' },
): string {
  const lines = raw.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = [`{key: ${options.key}}`, `{chord_style: ${options.chordStyle ?? 'number'}}`, '']

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    if (SECTION_LINE.test(trimmed)) {
      const label = trimmed.replace(/\s+/g, ' ')
      out.push(`{start_of_verse: ${label}}`)
      i += 1
      continue
    }

    if (isChordLine(trimmed) && i + 1 < lines.length) {
      const next = lines[i + 1]
      if (next.trim() && !isChordLine(next.trim()) && !SECTION_LINE.test(next.trim())) {
        const bracketed = trimmed
          .split(/\s+/)
          .filter(Boolean)
          .map((c) => `[${c}]`)
          .join('     ')
        out.push(bracketed)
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

/** Keep `{key: …}` in stored ChordPro aligned with the song’s original key. */
export function setChordProDocumentKey(content: string, key: string): string {
  const trimmed = content.replace(/\r\n/g, '\n').trim()
  if (!trimmed) {
    return `{key: ${key}}\n`
  }
  if (/\{key:\s*[^}]+\}/i.test(trimmed)) {
    return trimmed.replace(/\{key:\s*[^}]+\}/i, `{key: ${key}}`)
  }
  return `{key: ${key}}\n${trimmed}\n`
}