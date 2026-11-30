import type { QuestionChart } from '@/lib/data/analytics'

// One bar chart per question: how many applicants picked each option. Each option's full label
// sits above its bar, so the bars can use the whole card width and long labels wrap instead of
// being cut off.

const BAR_COLOR = '#1e3b5f'

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)

export function AnalyticsGraph({ chart }: { chart: QuestionChart }) {
  // Bars are scaled to the most-picked option, so the top bar always fills the track.
  const max = Math.max(1, ...chart.counts.map((item) => item.count))

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{chart.title}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{chart.prompt}</p>
      <p className="mb-4 mt-1 text-xs text-slate-500">
        {chart.respondents} {chart.respondents === 1 ? 'applicant' : 'applicants'} answered
      </p>

      {chart.respondents === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">No answers yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {chart.counts.map((item) => (
            <li key={item.label}>
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <span className="text-xs text-slate-700">{item.label}</span>
                <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500">
                  {item.count}
                  <span className="ml-1 text-slate-400">({percent(item.count, chart.respondents)}%)</span>
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                role="img"
                aria-label={`${item.label}: ${item.count} of ${chart.respondents} applicants`}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${(item.count / max) * 100}%`, background: BAR_COLOR }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
