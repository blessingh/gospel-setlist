import { useCallback, useEffect, useState } from 'react'
import {
  readSongChartFontScale,
  SONG_CHART_FONT_SCALE_DEFAULT,
  SONG_CHART_FONT_SCALE_MAX,
  SONG_CHART_FONT_SCALE_MIN,
  stepSongChartFontScale,
  writeSongChartFontScale,
} from '../lib/chords/songChartFontScale'

export function useSongChartFontScale() {
  const [scale, setScale] = useState(SONG_CHART_FONT_SCALE_DEFAULT)

  useEffect(() => {
    setScale(readSongChartFontScale())
  }, [])

  const increase = useCallback(() => {
    setScale((prev) => {
      const next = stepSongChartFontScale(prev, 'up')
      writeSongChartFontScale(next)
      return next
    })
  }, [])

  const decrease = useCallback(() => {
    setScale((prev) => {
      const next = stepSongChartFontScale(prev, 'down')
      writeSongChartFontScale(next)
      return next
    })
  }, [])

  return {
    scale,
    increase,
    decrease,
    canIncrease: scale < SONG_CHART_FONT_SCALE_MAX - 0.001,
    canDecrease: scale > SONG_CHART_FONT_SCALE_MIN + 0.001,
  }
}