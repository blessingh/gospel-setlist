interface UsageBarChartProps {
  title: string
  labels: string[]
  values: number[]
  valueSuffix?: string
  formatValue?: (n: number) => string
  maxBars?: number
}

export function UsageBarChart({
  title,
  labels,
  values,
  formatValue,
  maxBars = 14,
}: UsageBarChartProps) {
  const count = Math.min(labels.length, values.length, maxBars)
  if (count === 0) {
    return (
      <section className="usage-chart app-card">
        <h2 className="usage-chart__title">{title}</h2>
        <p className="text-muted text-sm">No data in this range yet.</p>
      </section>
    )
  }

  const start = Math.max(0, labels.length - maxBars)
  const sliceLabels = labels.slice(start)
  const sliceValues = values.slice(start)
  const max = Math.max(...sliceValues, 1)

  return (
    <section className="usage-chart app-card" aria-label={title}>
      <h2 className="usage-chart__title">{title}</h2>
      <div className="usage-chart__plot" role="img" aria-hidden>
        {sliceLabels.map((label, i) => {
          const v = sliceValues[i] ?? 0
          const pct = Math.round((v / max) * 100)
          const tip = formatValue ? formatValue(v) : String(v)
          return (
            <div key={`${label}-${i}`} className="usage-chart__bar-wrap">
              <div
                className="usage-chart__bar"
                style={{ height: `${Math.max(pct, 4)}%` }}
                title={`${label}: ${tip}`}
              />
              <span className="usage-chart__label">{label}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}