import { useMemo } from 'react'
import { renderSongHtml, type NotationMode } from '../lib/chords/renderSong'

interface ChordSheetViewProps {
  chordproContent: string
  originalKey: string
  userKey: string
  notation: NotationMode
  stage?: boolean
  /** Accessible name for the chart region */
  chartLabel?: string
}

export function ChordSheetView({
  chordproContent,
  originalKey,
  userKey,
  notation,
  stage = false,
  chartLabel = 'Chord chart',
}: ChordSheetViewProps) {
  const html = useMemo(
    () =>
      renderSongHtml(chordproContent, {
        originalKey,
        userKey,
        notation,
      }),
    [chordproContent, notation, originalKey, userKey],
  )

  return (
    <article
      className={`chord-sheet-card app-card p-4 ${stage ? 'stage-sheet text-lg' : ''}`}
      aria-label={chartLabel}
    >
      <div
        className="chord-sheet-content text-[15px] leading-snug"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  )
}