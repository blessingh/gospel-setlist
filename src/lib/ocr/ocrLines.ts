import type Tesseract from 'tesseract.js'

export type OcrBBox = { x0: number; y0: number; x1: number; y1: number }

export interface OcrWordSpan {
  text: string
  bbox: OcrBBox
}

export interface OcrTextLine {
  text: string
  bbox: OcrBBox
  words: OcrWordSpan[]
}

export function bboxCenterX(bbox: OcrBBox): number {
  return (bbox.x0 + bbox.x1) / 2
}

export function flattenOcrLines(page: Tesseract.Page): OcrTextLine[] {
  if (!page.blocks?.length) return []

  const lines: OcrTextLine[] = []
  for (const block of page.blocks) {
    for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) {
        const words = line.words
          .map((w) => ({
            text: w.text.replace(/\u200C/g, '').trim(),
            bbox: w.bbox,
          }))
          .filter((w) => w.text.length > 0)
        if (!words.length && !line.text.trim()) continue
        lines.push({
          text: line.text.replace(/\u200C/g, ''),
          bbox: line.bbox,
          words,
        })
      }
    }
  }

  return lines.sort((a, b) => {
    const dy = a.bbox.y0 - b.bbox.y0
    if (Math.abs(dy) > 4) return dy
    return a.bbox.x0 - b.bbox.x0
  })
}