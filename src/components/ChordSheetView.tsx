import { useMemo, type CSSProperties } from 'react'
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
  /** Multiplier for chart body text (song page reader control). */
  fontScale?: number
  /** Accessible name for the chart region */
  chartLabel?: string
}

export function ChordSheetView({
  chordproContent,
  originalKey,
  symbolKey,
  userKey,
  notation,
  contentMode = 'chords',
  stage = false,
  fontScale = 1,
  chartLabel = 'Chord chart',
}: ChordSheetViewProps) {
  const html = useMemo(() => {
    try {
      return renderSongHtml(chordproContent ?? '', {
        originalKey,
        symbolKey,
        userKey,
        notation,
      })
    } catch (err) {
      console.error('Chord chart render failed', err)
      return '<p class="text-muted text-sm">Could not display this chart. Try editing the song or refresh the page.</p>'
    }
  }, [chordproContent, notation, originalKey, symbolKey, userKey])

  return (
    <article
      className={`chord-sheet-card ${contentMode === 'lyrics' ? 'chord-sheet-card--lyrics' : ''} app-card p-4 ${stage ? 'stage-sheet text-lg' : ''}`}
      aria-label={chartLabel}
    >
      <div
        className="chord-sheet-content leading-snug"
        style={
          { '--chord-sheet-scale': fontScale } as CSSProperties
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  )
}