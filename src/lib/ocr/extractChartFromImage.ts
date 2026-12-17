import { repairSectionLabelLinesInChart } from '../chords/sectionLabels'
import { createWorker } from 'tesseract.js'
import { chartFromOcrGeometry } from './chartFromOcrGeometry'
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
  const worker = await createWorker('eng+tam', undefined, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(m.progress)
      }
    },
  })

  try {
    await worker.setParameters({
      preserve_interword_spaces: '1',
    })

    const { data } = await worker.recognize(
      file,
      {},
      { text: true, blocks: true },
    )

    const parsed = parseOcrChartText(data.text)
    const aligned = chartFromOcrGeometry(data)

    const rawChart = repairSectionLabelLinesInChart(aligned ?? parsed.rawChart)

    return {
      title: parsed.title,
      titleTa: parsed.titleTa,
      titleEn: parsed.titleEn,
      key: parsed.key,
      rawChart,
      chordStyle: parsed.chordStyle,
    }
  } finally {
    await worker.terminate()
  }
}