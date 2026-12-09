import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// The numbers behind /admin/analytics, as public.analytics_report returns them
// (supabase/migrations/20261209191233_analytics_events.sql).
export type AnalyticsReport = {
  totals: { pageviews: number; visitors: number; clicks: number; sponsor_clicks: number }
  daily: { day: string; pageviews: number; visitors: number }[]
  pages: { path: string; views: number; visitors: number }[]
  clicks: { category: string; label: string; href: string | null; clicks: number }[]
  sponsors: { category: 'sponsor' | 'partner'; label: string; impressions: number; clicks: number }[]
  referrers: { referrer: string; visits: number }[]
  devices: { device: string; visitors: number }[]
}

export const ANALYTICS_RANGES = [7, 30, 90] as const
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number]

/** The report for the last `days` days, or null when it can't be read (the migration isn't applied yet). */
export async function getAnalyticsReport(days: AnalyticsRange): Promise<AnalyticsReport | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('analytics_report', { days })
  if (error || !data) {
    logSupabaseError('getAnalyticsReport: failed to load the report', error)
    return null
  }
  return data as AnalyticsReport
}
