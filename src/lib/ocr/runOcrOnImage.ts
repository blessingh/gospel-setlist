import { createWorker, type RecognizeResult } from 'tesseract.js'

export async function runOcrOnImage(
  file: File,
  languages: string,
  onProgress?: (fraction: number) => void,
): Promise<RecognizeResult['data']> {
  const worker = await createWorker(languages, undefined, {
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

    const { data } = await worker.recognize(file, {}, { text: true, blocks: true })
    return data
  } finally {
    await worker.terminate()
  }
}