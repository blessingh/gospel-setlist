import Tesseract from 'tesseract.js'
import { parseOcrChartText } from './parseOcrChartText'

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
  const { data } = await Tesseract.recognize(file, 'eng+tam', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(m.progress)
      }
    },
  })

  const parsed = parseOcrChartText(data.text)

  return {
    title: parsed.title,
    titleTa: parsed.titleTa,
    titleEn: parsed.titleEn,
    key: parsed.key,
    rawChart: parsed.rawChart,
    chordStyle: parsed.chordStyle,
  }
}