import { signOut } from '@/lib/auth/actions'
import { KpiCards } from "@/components/admin/KpiCards";
import { AnalyticsGraph } from "@/components/admin/AnalyticsGraph";
import { getHackerInterestCharts } from "@/lib/data/analytics";
import { getDashboardStats } from "@/lib/data/dashboardStats";
import { requireRole } from '@/lib/auth/dal'

export default async function AdminDashboard() {
  //Second layer of defense to prevent unauthorized users from accessing the admin dashboard
  await requireRole(['admin'])
  const [stats, charts] = await Promise.all([getDashboardStats(), getHackerInterestCharts()])

  return (
    <div className="min-h-screen bg-slate-50 text-foreground" >
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">overview</p>
            <h1 className="mt-1 text-3xl font-semibold text-slate-900">Organizer Dashboard</h1>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-500 hover:border-slate-300 hover:text-slate-900"
            >
              Sign out
            </button>
          </form>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <KpiCards stats={stats} />
        </section>

        <section>
          <h2 className="mb-1 text-xl font-semibold text-slate-900">Hacker Interests</h2>
          <p className="mb-4 text-sm text-slate-500">What hacker applicants picked on the application.</p>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {charts.map((chart) => (
              <AnalyticsGraph key={chart.id} chart={chart} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
