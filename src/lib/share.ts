export function buildSetlistShareUrl(setlistId: string, shareSlug?: string): string {
  const base =
    typeof window !== 'undefined' ? window.location.origin : 'https://test-setlist.app'
  const path = shareSlug
    ? `/setlists/${setlistId}?s=${encodeURIComponent(shareSlug)}`
    : `/setlists/${setlistId}?share=1`
  return `${base}${path}`
}

export async function copySetlistShareLink(
  setlistId: string,
  shareSlug?: string,
): Promise<boolean> {
  const url = buildSetlistShareUrl(setlistId, shareSlug)
  try {
    await navigator.clipboard.writeText(url)
    return true
  } catch {
    return false
  }
}