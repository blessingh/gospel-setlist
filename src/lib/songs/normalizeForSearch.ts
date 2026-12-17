const ZERO_WIDTH = /[\u200b-\u200d\ufeff]/g

/** Normalize text for substring song search (Tamil + Latin). */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFKC')
    .replace(ZERO_WIDTH, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}