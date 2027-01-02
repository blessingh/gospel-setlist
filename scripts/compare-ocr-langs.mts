import Tesseract from 'tesseract.js'

const path = process.argv[2]!
for (const lang of ['eng', 'tam', 'tam+eng', 'eng+tam']) {
  const { data } = await Tesseract.recognize(path, lang, { logger: () => {} })
  const tamil = (data.text.match(/[\u0B80-\u0BFF]/g) ?? []).length
  console.log(`=== ${lang} tamil=${tamil} blocks=${data.blocks?.length ?? 0} ===`)
  console.log(data.text.slice(0, 700))
  console.log()
}