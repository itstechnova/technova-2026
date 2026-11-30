import 'server-only'

import { APPLICATION_ROLES, type ApplicationRole } from '@/lib/application/applicationTypes'
import { isReviewStatus, type ReviewStatus } from '@/lib/applicationReview'
import { requireRole } from '@/lib/auth/dal'
import { REVIEW_SOURCES } from '@/lib/data/reviewApplications'
import { fetchAllPages } from '@/lib/supabase/batch'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Counts for the admin dashboard's KPI cards. Read-only, and reads no answers or names: only how
// many applications each table has and, once the status migration is applied, their `status`.

export type RoleStats = {
  role: ApplicationRole
  submitted: number
  /** Per decision. All zero (and `pending` = submitted) until the status migration is applied. */
  byStatus: Record<ReviewStatus, number>
}

export type DashboardStats = {
  roles: RoleStats[]
  totalSubmitted: number
  totalAccepted: number
  /** Whether the `status` column exists, i.e. decisions can be counted. */
  decisionsEnabled: boolean
}

const emptyCounts = (): Record<ReviewStatus, number> => ({ pending: 0, accepted: 0, rejected: 0, waitlisted: 0 })

async function roleStats(role: ApplicationRole): Promise<RoleStats & { decisionsEnabled: boolean }> {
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

  if (!error) {
    const byStatus = emptyCounts()
    for (const row of data ?? []) byStatus[isReviewStatus(row.status) ? row.status : 'pending'] += 1
    return { role, submitted: data?.length ?? 0, byStatus, decisionsEnabled: true }
  }

  // 42703: no status column yet. Count the rows instead, without reading any of them.
  if (error.code !== '42703') {
    logSupabaseError(`dashboardStats(${role}): failed to load statuses`, error)
    throw new Error('Could not load dashboard stats.')
  }
  const { count, error: countError } = await supabase.from(table).select('*', { count: 'exact', head: true })
  if (countError) {
    logSupabaseError(`dashboardStats(${role}): failed to count applications`, countError)
    throw new Error('Could not load dashboard stats.')
  }
  const submitted = count ?? 0
  return { role, submitted, byStatus: { ...emptyCounts(), pending: submitted }, decisionsEnabled: false }
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await requireRole(['admin'])
  const results = await Promise.all(APPLICATION_ROLES.map(roleStats))

  return {
    roles: results.map(({ role, submitted, byStatus }) => ({ role, submitted, byStatus })),
    totalSubmitted: results.reduce((sum, r) => sum + r.submitted, 0),
    totalAccepted: results.reduce((sum, r) => sum + r.byStatus.accepted, 0),
    decisionsEnabled: results.every((r) => r.decisionsEnabled),
  }
}
