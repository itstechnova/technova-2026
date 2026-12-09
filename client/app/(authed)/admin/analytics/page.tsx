import type { Metadata } from 'next'
import { AnalyticsReportView } from '@/components/admin/AnalyticsReportView'
import { PageLayout } from '@/components/admin/PageLayout'
import { requireRole } from '@/lib/auth/dal'
import { ANALYTICS_RANGES, getAnalyticsReport, type AnalyticsRange } from '@/lib/data/analytics'

export const metadata: Metadata = { title: 'Analytics' }

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireRole(['admin'])
  const requested = Number((await searchParams).days)
  const days: AnalyticsRange = ANALYTICS_RANGES.find((range) => range === requested) ?? 30
  const report = await getAnalyticsReport(days)

  return (
    <PageLayout section="overview" title="Analytics">
      <AnalyticsReportView report={report} days={days} />
    </PageLayout>
  )
}
