import { repairSectionLabelLinesInChart } from '../chords/sectionLabels'
import { chartFromOcrGeometry } from './chartFromOcrGeometry'
import { parseOcrChartText } from './parseOcrChartText'
import { chartHasSubstantialTamil, repairEnglishOcrChart } from './repairOcrChart'
import { runOcrOnImage } from './runOcrOnImage'
import {
  finalizeOcrImport,
  lyricLinesLookFailed,
} from './sanitizeOcrImport'

export interface ChartFromImageResult {
  title: string
  titleTa?: string
  titleEn?: string
  key?: string
  rawChart: string
  chordStyle: 'number' | 'symbol'
}

export async function extractChartFromImage(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<ChartFromImageResult> {
  let data = await runOcrOnImage(file, 'eng', onProgress)

  const engParsed = parseOcrChartText(data.text)
  const engAligned = chartFromOcrGeometry(data)
  const engBase = repairSectionLabelLinesInChart(
    engAligned ?? engParsed.rawChart,
  )
  const engChart = repairEnglishOcrChart(engBase)

  const englishChartOk =
    !lyricLinesLookFailed(engChart) || !lyricLinesLookFailed(engBase)

  if (!englishChartOk && !chartHasSubstantialTamil(data.text)) {
    onProgress?.(0)
    data = await runOcrOnImage(file, 'eng+tam', (f) => onProgress?.(f * 0.5 + 0.5))
  } else if (englishChartOk) {
    return finalizeOcrImport(engParsed, engChart, data.text)
  }

  const parsed = parseOcrChartText(data.text)
  const aligned = chartFromOcrGeometry(data)
  const base = repairSectionLabelLinesInChart(aligned ?? parsed.rawChart)
  const rawChart = repairEnglishOcrChart(base)

  return finalizeOcrImport(
    parsed,
    lyricLinesLookFailed(rawChart) && !lyricLinesLookFailed(base)
      ? base
      : rawChart,
    data.text,
  )
}