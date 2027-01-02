import assert from 'node:assert/strict'
import { createWorker, type RecognizeResult } from 'tesseract.js'
import { normalizePastedChartText } from '../src/lib/chords/pasteChartNormalize.ts'
import { chartFromOcrData } from '../src/lib/ocr/extractChartFromImage.ts'
import { shouldRetryWithTamilOcr } from '../src/lib/ocr/ocrLanguagePick.ts'
import { thresholdOcrPhoto } from '../src/lib/ocr/prepareOcrPhoto.ts'

const englishMisread = `Em Cc Bm Em
Bia uw Brefed QO AHDLSD Qian Gy]
G D
gnad e1G55Cry I`
assert.equal(shouldRetryWithTamilOcr(englishMisread, englishMisread), true)

const text = `Indha Pudhiya Naalil - C#m (Em)
Em            AC      D GM7
இந்த புதிய நாளில் ஒரு அற்புதம் செய்வாரே
Em Cc Bm Em
இந்த புதிய நாளில் ஒரு அற்புதம் செய்வாரே] i
ஹலேலூயா ஹலேலூயா
G D .
தூக்கி எடுத்தீரே ்‌
G Bm
தூக்கி எடுத்தீரே`

function assertTamilChart(data: RecognizeResult['data']) {
  const chart = chartFromOcrData(data)
  const normalized = normalizePastedChartText(chart.rawChart)
  assert.match(chart.title, /Indha .* Naalil/i)
  assert.equal(chart.key, 'Em')
  assert.match(normalized, /^Em\s+A\s+C\s+D\s+Gmaj7\nஇந்த புதிய நாளில்/m)
  assert.match(normalized, /Em\s+C\s+Bm\s+Em\nஇந்த புதிய நாளில்/)
  assert.match(normalized, /G\s+D\nதூக்கி எடுத்தீரே/)
  assert.match(normalized, /G\s+Bm\nதூக்கி எடுத்தீரே/)
  assert.doesNotMatch(normalized, /செய்வாரே\]|^AC\b/m)
  return normalized
}

assertTamilChart({ text, blocks: null } as RecognizeResult['data'])
const english = chartFromOcrData({
  text: 'Example Song\nD\nA thousand generations\nG D\nFalling down in worship',
  blocks: null,
} as RecognizeResult['data'])
assert.match(normalizePastedChartText(english.rawChart), /G D\nFalling down in worship/)

const width = 64
const height = 32
const rgba = new Uint8ClampedArray(width * height * 4)
for (let i = 0; i < width * height; i++) {
  const x = i % width
  const value = x === 16 || x === 48 ? 25 : 100 + x
  rgba.set([value, value, value, 255], i * 4)
}
thresholdOcrPhoto(rgba, width, height)
assert.deepEqual([15, 16, 47, 48].map((x) => rgba[x * 4]), [255, 0, 255, 0])

// Optional real-image regression, using a PNG produced by thresholdOcrPhoto.
if (process.argv[2]) {
  const worker = await createWorker('tam+eng')
  try {
    await worker.setParameters({ preserve_interword_spaces: '1' })
    const { data } = await worker.recognize(process.argv[2], {}, { text: true, blocks: true })
    const chart = assertTamilChart(data)
    assert.match(chart, /புது கிருபை தாருமே/)
  } finally {
    await worker.terminate()
  }
}
console.log('OCR regression checks passed')