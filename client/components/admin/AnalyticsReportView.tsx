import Link from 'next/link'
import { ANALYTICS_RANGES, type AnalyticsRange, type AnalyticsReport } from '@/lib/data/analytics'

// What /admin/analytics shows: totals, page views per day, the sponsor table and the top lists.

const number = new Intl.NumberFormat('en-CA')
const dayLabel = new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const formatDay = (day: string) => dayLabel.format(new Date(`${day}T00:00:00Z`))
const rate = (clicks: number, impressions: number) => (impressions ? `${((clicks / impressions) * 100).toFixed(1)}%` : 'n/a')

const CLICK_KINDS: Record<string, string> = { sponsor: 'Sponsor', partner: 'Partner', outbound: 'External link', link: 'Link', button: 'Button' }

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-slate-200 pt-6">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {note && <p className="mt-1 text-sm text-slate-500">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Table({ head, rows, empty }: { head: string[]; rows: (string | number)[][]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500">{empty}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            {head.map((label, i) => (
              <th key={label} scope="col" className={`py-2 font-medium ${i === 0 ? 'pr-4' : 'pl-4 text-right'}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-slate-100 last:border-0">
              {row.map((cell, i) => (
                <td key={i} className={`py-2 ${i === 0 ? 'max-w-[22rem] truncate pr-4 text-slate-900' : 'pl-4 text-right tabular-nums text-slate-700'}`}>
                  {typeof cell === 'number' ? number.format(cell) : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Page views per day: one bar a day, its numbers on hover, and the same figures as a table underneath. */
function DailyChart({ daily }: { daily: AnalyticsReport['daily'] }) {
  const peak = Math.max(1, ...daily.map(({ pageviews }) => pageviews))
  // A label under roughly every seventh bar keeps the axis readable at 90 days.
  const every = Math.max(1, Math.ceil(daily.length / 7))
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs text-slate-500">
        <span>Peak: {number.format(peak === 1 && daily.every(({ pageviews }) => pageviews === 0) ? 0 : peak)} page views in a day</span>
      </div>
      <div className="mt-3 flex h-44 items-end gap-0.5 border-b border-slate-200" role="img" aria-label="Page views per day; the table below has the figures">
        {daily.map(({ day, pageviews, visitors }) => (
          <div key={day} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t bg-admin-navy/80 group-hover:bg-admin-navy" style={{ height: `${(pageviews / peak) * 100}%`, minHeight: pageviews ? 2 : 0 }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white group-hover:block">
              {formatDay(day)}: {number.format(pageviews)} views, {number.format(visitors)} visitors
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-[11px] text-slate-500">
        {daily.map(({ day }, i) => (
          <span key={day} className="flex-1 overflow-visible whitespace-nowrap">
            {i % every === 0 ? formatDay(day) : ''}
          </span>
        ))}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-slate-600">Show as a table</summary>
        <div className="mt-3 max-h-72 overflow-y-auto">
          <Table head={['Day', 'Page views', 'Visitors']} rows={[...daily].reverse().map(({ day, pageviews, visitors }) => [formatDay(day), pageviews, visitors])} empty="No days in this range." />
        </div>
      </details>
    </div>
  )
}

export function AnalyticsReportView({ report, days }: { report: AnalyticsReport | null; days: AnalyticsRange }) {
  return (
    <div className="flex flex-col gap-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          Page views, clicks and sponsor numbers recorded by the site itself. A visitor is one browser tab&apos;s visit, not a person; admin pages and
          visitors who ask not to be tracked are left out.
        </p>
        <nav aria-label="Time range" className="flex gap-1 rounded-full border border-slate-200 bg-white p-1 text-sm">
          {ANALYTICS_RANGES.map((range) => (
            <Link
              key={range}
              href={`/admin/analytics?days=${range}`}
              aria-current={range === days ? 'page' : undefined}
              className={`rounded-full px-3 py-1 ${range === days ? 'bg-admin-navy text-white' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {range} days
            </Link>
          ))}
        </nav>
      </div>

      {!report ? (
        <Panel title="No analytics to show yet">
          <p className="text-sm text-slate-600">
            The report could not be loaded. If this is a new setup, apply <code>supabase/migrations/20261209191233_analytics_events.sql</code> to the
            Supabase project, then reload this page.
          </p>
        </Panel>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              ['Page views', report.totals.pageviews],
              ['Visitors', report.totals.visitors],
              ['Clicks', report.totals.clicks],
              ['Sponsor clicks', report.totals.sponsor_clicks],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">{number.format(value as number)}</dd>
              </div>
            ))}
          </dl>

          <Panel title="Page views per day" note={`The last ${days} days, in Toronto time.`}>
            <DailyChart daily={report.daily} />
          </Panel>

          <Panel title="Sponsors and partners" note="Views count how often a logo scrolled into view, once per page view. Clicks are clicks through to their website.">
            <Table
              head={['Name', 'Type', 'Logo views', 'Clicks', 'Click rate']}
              rows={report.sponsors.map(({ label, category, impressions, clicks }) => [label, CLICK_KINDS[category], impressions, clicks, rate(clicks, impressions)])}
              empty="No sponsor views or clicks in this range."
            />
          </Panel>

          <div className="grid gap-x-10 gap-y-8 xl:grid-cols-2">
            <Panel title="Top pages">
              <Table head={['Page', 'Views', 'Visitors']} rows={report.pages.map(({ path, views, visitors }) => [path, views, visitors])} empty="No page views in this range." />
            </Panel>
            <Panel title="Top clicks" note="Every link and button, named by its label.">
              <Table
                head={['Clicked', 'Type', 'Clicks']}
                rows={report.clicks.map(({ label, category, clicks }) => [label, CLICK_KINDS[category] ?? category, clicks])}
                empty="No clicks in this range."
              />
            </Panel>
            <Panel title="Where visitors came from" note="The site that linked here, for visits that arrived from another site.">
              <Table head={['Site', 'Visits']} rows={report.referrers.map(({ referrer, visits }) => [referrer, visits])} empty="No visits from other sites in this range." />
            </Panel>
            <Panel title="Devices" note="By screen width.">
              <Table head={['Device', 'Visitors']} rows={report.devices.map(({ device, visitors }) => [device[0].toUpperCase() + device.slice(1), visitors])} empty="No visits in this range." />
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
