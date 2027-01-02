import { repairSectionLabelLinesInChart } from '../chords/sectionLabels'
import { chartFromOcrGeometry } from './chartFromOcrGeometry'
import { cleanTamilOcrText } from './cleanTamilOcrText'
import { shouldRetryWithTamilOcr } from './ocrLanguagePick'
import { parseOcrChartText } from './parseOcrChartText'
import { prepareOcrPhoto } from './prepareOcrPhoto'
import { chartHasSubstantialTamil, repairEnglishOcrChart } from './repairOcrChart'
import { runOcrOnImage } from './runOcrOnImage'
import {
  finalizeOcrImport,
  lyricLinesLookFailed,
} from './sanitizeOcrImport'
import type { RecognizeResult } from 'tesseract.js'

export interface ChartFromImageResult {
  title: string
  titleTa?: string
  titleEn?: string
  key?: string
  rawChart: string
  chordStyle: 'number' | 'symbol'
}

export function chartFromOcrData(data: RecognizeResult['data']): ChartFromImageResult {
  const tamil = chartHasSubstantialTamil(data.text)
  // Mixed-script boxes can split one printed line into several fragments.
  const text = tamil ? cleanTamilOcrText(data.text) : data.text
  const parsed = parseOcrChartText(text)
  const aligned = tamil ? null : chartFromOcrGeometry(data)
  const base = repairSectionLabelLinesInChart(aligned ?? parsed.rawChart)
  return finalizeOcrImport(parsed, tamil ? base : repairEnglishOcrChart(base), text)
}

export async function extractChartFromImage(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<ChartFromImageResult> {
  const english = await runOcrOnImage(file, 'eng', (f) => onProgress?.(f * 0.5))
  const initial = chartFromOcrData(english)
  const initialFailed = lyricLinesLookFailed(initial.rawChart)
  if (shouldRetryWithTamilOcr(english.text, initial.rawChart) ||
      initialFailed) {
    const prepared = await prepareOcrPhoto(file).catch(() => file)
    const bilingual = await runOcrOnImage(prepared, 'tam+eng', (f) =>
      onProgress?.(0.5 + f * (prepared === file ? 0.5 : 0.4)),
    )
    const candidate = chartFromOcrData(bilingual)
    if (hasTamilLyrics(candidate.rawChart)) {
      onProgress?.(1)
      return candidate
    }

    // Thresholding can erase faint ink; retry the original if English and the
    // processed pass both failed to produce plausible lyrics.
    if (prepared !== file && initialFailed) {
      const original = await runOcrOnImage(file, 'tam+eng', (f) =>
        onProgress?.(0.9 + f * 0.1),
      )
      const fallback = chartFromOcrData(original)
      if (hasTamilLyrics(fallback.rawChart) || !lyricLinesLookFailed(fallback.rawChart)) {
        onProgress?.(1)
        return fallback
      }
    }
    if (initialFailed && !lyricLinesLookFailed(candidate.rawChart)) {
      onProgress?.(1)
      return candidate
    }
  }

  onProgress?.(1)
  return initial
}

function hasTamilLyrics(chart: string): boolean {
  return chart.split('\n').filter((line) => (line.match(/[\u0B85-\u0BB9]/g) ?? []).length >= 5).length >= 2
}