import Tesseract from 'tesseract.js'
import { repairSectionLabelLinesInChart } from '../src/lib/chords/sectionLabels.ts'
import { chartFromOcrGeometry } from '../src/lib/ocr/chartFromOcrGeometry.ts'
import { parseOcrChartText } from '../src/lib/ocr/parseOcrChartText.ts'
import { repairEnglishOcrChart } from '../src/lib/ocr/repairOcrChart.ts'
import { isChordOnlyLine } from '../src/lib/ocr/chordLineDetect.ts'
import { flattenOcrLines } from '../src/lib/ocr/ocrLines.ts'
import { normalizePastedChartText } from '../src/lib/chords/pasteChartNormalize.ts'
import { lyricLinesLookFailed } from '../src/lib/ocr/sanitizeOcrImport.ts'

const path = process.argv[2]!
const { data } = await Tesseract.recognize(path, 'eng', { logger: () => {} })

const flat = flattenOcrLines(data)
console.log('flat lines', flat.length)
for (const l of flat.slice(0, 20)) {
  console.log(l.text.trim().slice(0, 55), '| chord', isChordOnlyLine(l.text.trim()))
}

const engParsed = parseOcrChartText(data.text)
const engAligned = chartFromOcrGeometry(data)
console.log('\nparsed raw head:\n', engParsed.rawChart.slice(0, 500))
const base = repairSectionLabelLinesInChart(engAligned ?? engParsed.rawChart)
const chart = repairEnglishOcrChart(base)

const verseChunk = chart.split(/Chorus/i)[0]!
console.log('\n=== repaired verse lines ===')
verseChunk.split('\n').forEach((l, idx) => console.log(idx, JSON.stringify(l)))

console.log('aligned head:\n', engAligned?.slice(0, 900))
console.log('\nafter repair:\n', chart.slice(0, 900))
console.log('lyric failed?', lyricLinesLookFailed(chart))
console.log('\n=== normalizePasted (verse) ===\n')
console.log(normalizePastedChartText(chart).split(/CHORUS|Chorus/i)[0])