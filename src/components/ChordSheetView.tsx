import { useMemo } from 'react'
import type { ChartContentMode } from '../lib/chords/chartContentMode'
import { renderSongHtml, type NotationMode } from '../lib/chords/renderSong'

interface ChordSheetViewProps {
  chordproContent: string
  originalKey: string
  /** Key symbols are stored in after catalog normalize; drives letter transpose. */
  symbolKey?: string
  userKey: string
  notation: NotationMode
  contentMode?: ChartContentMode
  stage?: boolean
  /** Accessible name for the chart region */
  chartLabel?: string
}

export function ChordSheetView({
  chordproContent,
  originalKey,
  symbolKey,
  userKey,
  notation,
  contentMode = 'both',
  stage = false,
  chartLabel = 'Chord chart',
}: ChordSheetViewProps) {
  const html = useMemo(
    () =>
      renderSongHtml(chordproContent, {
        originalKey,
        symbolKey,
        userKey,
        notation,
      }),
    [chordproContent, notation, originalKey, symbolKey, userKey],
  )

  return (
    <article
      className={`chord-sheet-card chord-sheet-card--${contentMode} app-card p-4 ${stage ? 'stage-sheet text-lg' : ''}`}
      aria-label={chartLabel}
    >
      <div
        className="chord-sheet-content text-[15px] leading-snug"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  )
}