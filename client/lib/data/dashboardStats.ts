import 'server-only'

import { APPLICATION_ROLES, type ApplicationRole } from '@/lib/application/applicationTypes'
import { isReviewStatus, type ReviewStatus } from '@/lib/applicationReview'
import { requireRole } from '@/lib/auth/dal'
import { REVIEW_SOURCES } from '@/lib/data/reviewApplications'
import { fetchAllPages } from '@/lib/supabase/batch'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Counts for the admin dashboard's KPI cards. Read-only, and reads no answers or names: only each
// application's `status`.

export type RoleStats = {
  role: ApplicationRole
  submitted: number
  byStatus: Record<ReviewStatus, number>
}

export type DashboardStats = {
  roles: RoleStats[]
  totalSubmitted: number
  totalAccepted: number
}

const emptyCounts = (): Record<ReviewStatus, number> => ({ pending: 0, accepted: 0, rejected: 0, waitlisted: 0 })

async function roleStats(role: ApplicationRole): Promise<RoleStats> {
  const { table, idColumn } = REVIEW_SOURCES[role]
  const supabase = await createClient()

  // Only the status column: one short word per application.
  const { data, error } = await fetchAllPages((from, to) =>
    supabase
      .from(table)
      .select('status')
      .order(idColumn)
      .range(from, to)
      .overrideTypes<{ status: unknown }[], { merge: false }>()
  )

  if (error) {
    logSupabaseError(`dashboardStats(${role}): failed to load statuses`, error)
    throw new Error('Could not load dashboard stats.')
  }

  const byStatus = emptyCounts()
  for (const row of data ?? []) byStatus[isReviewStatus(row.status) ? row.status : 'pending'] += 1
  return { role, submitted: data?.length ?? 0, byStatus }
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await requireRole(['admin'])
  const roles = await Promise.all(APPLICATION_ROLES.map(roleStats))

  return {
    roles,
    totalSubmitted: roles.reduce((sum, r) => sum + r.submitted, 0),
    totalAccepted: roles.reduce((sum, r) => sum + r.byStatus.accepted, 0),
  }
}
