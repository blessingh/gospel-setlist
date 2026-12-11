import Tesseract from 'tesseract.js'
import { readFileSync } from 'fs'
import { parseOcrChartText } from '../src/lib/ocr/parseOcrChartText'

const path = process.argv[2]
if (!path) {
  console.error('Usage: npx tsx scripts/test-ocr-sample.ts <image>')
  process.exit(1)
}

const buf = readFileSync(path)
const { data } = await Tesseract.recognize(buf, 'eng+tam')
console.log('--- RAW ---')
console.log(data.text)
console.log('--- PARSED ---')
console.log(JSON.stringify(parseOcrChartText(data.text), null, 2))