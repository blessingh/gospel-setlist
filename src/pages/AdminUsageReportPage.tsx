import { useCallback, useEffect, useMemo, useState } from 'react'
import { AdminOnly } from '../components/AdminOnly'
import { UsageBarChart } from '../components/UsageBarChart'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  fetchAdminUsageReport,
  usageReportRange,
  type AdminUsageReport,
} from '../lib/supabase/adminUsageApi'
import { formatUsageDuration } from '../lib/usage/formatUsageDuration'

const RANGE_OPTIONS = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
] as const

function shortDayLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function mergeDailySeries(
  from: string,
  to: string,
  rows: AdminUsageReport['daily'],
): AdminUsageReport['daily'] {
  const byDate = new Map(rows.map((r) => [r.date, r]))
  const out: AdminUsageReport['daily'] = []
  const start = new Date(`${from}T12:00:00Z`)
  const end = new Date(`${to}T12:00:00Z`)
  for (let t = start.getTime(); t <= end.getTime(); t += 86_400_000) {
    const date = new Date(t).toISOString().slice(0, 10)
    const row = byDate.get(date)
    out.push(
      row ?? {
        date,
        users: 0,
        active_seconds: 0,
        sessions: 0,
      },
    )
  }
  return out
}

export function AdminUsageReportPage() {
  useDocumentTitle('Usage report')
  const [rangeDays, setRangeDays] = useState(30)
  const [report, setReport] = useState<AdminUsageReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (days: number) => {
    setLoading(true)
    setError(null)
    try {
      const { from, to } = usageReportRange(days)
      const data = await fetchAdminUsageReport(from, to)
      setReport(data)
    } catch (e) {
      setReport(null)
      setError(e instanceof Error ? e.message : 'Could not load usage report')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(rangeDays)
  }, [load, rangeDays])

  const daily = useMemo(() => {
    if (!report) return []
    return mergeDailySeries(report.from, report.to, report.daily)
  }, [report])

  const chartLabels = useMemo(
    () => daily.map((d) => shortDayLabel(d.date)),
    [daily],
  )

  return (
    <AdminOnly>
      <div className="usage-report flex flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold tracking-tight">Usage report</h1>
          <p className="text-muted mt-1 text-sm">
            Daily active users, session starts, and estimated active time in the
            app (while a tab is open and visible).
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              className={
                rangeDays === opt.days ? 'btn-primary text-sm' : 'btn-secondary text-sm'
              }
              onClick={() => setRangeDays(opt.days)}
              disabled={loading && rangeDays === opt.days}
            >
              {opt.label}
            </button>
          ))}
          {report && (
            <span className="text-muted text-xs">
              {report.from} → {report.to}
            </span>
          )}
        </div>

        {error && (
          <p className="rounded-md border border-red-300/60 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </p>
        )}

        {loading && !report && (
          <p className="text-muted text-sm">Loading usage…</p>
        )}

        {report && (
          <>
            <section className="usage-summary grid gap-3 sm:grid-cols-3">
              <div className="app-card usage-summary__card">
                <p className="usage-summary__label">Unique users</p>
                <p className="usage-summary__value">
                  {report.summary.distinct_users}
                </p>
              </div>
              <div className="app-card usage-summary__card">
                <p className="usage-summary__label">Session starts</p>
                <p className="usage-summary__value">
                  {report.summary.session_starts}
                </p>
              </div>
              <div className="app-card usage-summary__card">
                <p className="usage-summary__label">Total active time</p>
                <p className="usage-summary__value">
                  {formatUsageDuration(report.summary.active_seconds)}
                </p>
              </div>
            </section>

            <UsageBarChart
              title="Daily active users"
              labels={chartLabels}
              values={daily.map((d) => d.users)}
              formatValue={(n) => `${n} user${n === 1 ? '' : 's'}`}
            />

            <UsageBarChart
              title="Daily active time"
              labels={chartLabels}
              values={daily.map((d) => d.active_seconds)}
              formatValue={formatUsageDuration}
            />

            <UsageBarChart
              title="Daily session starts"
              labels={chartLabels}
              values={daily.map((d) => d.sessions)}
              formatValue={(n) => `${n} session${n === 1 ? '' : 's'}`}
            />

            <section className="app-card">
              <h2 className="usage-chart__title">Top users by active time</h2>
              {report.by_user.length === 0 ? (
                <p className="text-muted text-sm">No per-user data yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="usage-table w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left font-medium">User</th>
                        <th className="text-right font-medium">Days active</th>
                        <th className="text-right font-medium">Sessions</th>
                        <th className="text-right font-medium">Active time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.by_user.map((u) => (
                        <tr key={u.user_id}>
                          <td>
                            <span className="font-medium">
                              {u.display_name || u.email}
                            </span>
                            {u.display_name && u.email ? (
                              <span className="text-muted block text-xs">
                                {u.email}
                              </span>
                            ) : null}
                          </td>
                          <td className="text-right tabular-nums">
                            {u.days_active}
                          </td>
                          <td className="text-right tabular-nums">
                            {u.session_starts}
                          </td>
                          <td className="text-right tabular-nums">
                            {formatUsageDuration(u.active_seconds)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminOnly>
  )
}