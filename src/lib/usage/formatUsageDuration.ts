export function formatUsageDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  if (s < 60) return `${s}s`
  const mins = Math.floor(s / 60)
  const rem = s % 60
  if (mins < 60) {
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`
  }
  const hours = Math.floor(mins / 60)
  const minPart = mins % 60
  if (minPart === 0) return `${hours}h`
  return `${hours}h ${minPart}m`
}