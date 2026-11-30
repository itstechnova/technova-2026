'use server'

import { isApplicationRole } from '@/lib/application/applicationTypes'
import { isReviewStatus } from '@/lib/applicationReview'
import { REVIEW_SOURCES } from '@/lib/data/reviewApplications'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Organizer decisions on an application (hacker, mentor, volunteer or judge). These are the only
// writes the review pages make, and each changes exactly one column (score or status) of exactly
// one row. Applicants' answers are never written here, nothing is deleted, and accepting does not
// send an email.
//
// No revalidatePath: the admin pages are dynamic (nothing cached to clear), and the table keeps
// its own copy of the rows, so re-rendering the page after each save would only re-send every
// application for nothing.

export type ReviewResult = { ok: true } | { ok: false; error: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NOT_SAVED = 'Could not save. Please refresh and try again.'

/**
 * Server Actions are public endpoints, so the role is checked here (not only by the admin layout),
 * and RLS checks it again: UPDATE on every application table is admin-only.
 */
async function adminClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user?.app_metadata?.role === 'admin' ? supabase : null
}

async function updateOne(
  role: unknown,
  id: unknown,
  column: 'score' | 'status',
  value: number | string | null
): Promise<ReviewResult> {
  // Every argument is untrusted: the table comes from REVIEW_SOURCES, never from the request.
  if (!isApplicationRole(role)) return { ok: false, error: NOT_SAVED }
  if (typeof id !== 'string' || !UUID.test(id)) return { ok: false, error: NOT_SAVED }

  const supabase = await adminClient()
  if (!supabase) return { ok: false, error: 'Not authorized.' }

  const { table, idColumn } = REVIEW_SOURCES[role]
  const { data, error } = await supabase
    .from(table)
    .update({ [column]: value })
    .eq(idColumn, id)
    .select(idColumn)

  if (error) {
    logSupabaseError(`review: failed to update ${table}.${column}`, error)
    if (error.code === '42703') {
      return { ok: false, error: 'Decisions are not available yet: the status migration has not been applied.' }
    }
    return { ok: false, error: NOT_SAVED }
  }
  // The id column is the primary key, so this is 0 (no such row, or RLS refused) or 1.
  if (!data || data.length !== 1) {
    console.error(`review: ${table}.${column} update matched ${data?.length ?? 0} rows for ${id}`)
    return { ok: false, error: NOT_SAVED }
  }

  return { ok: true }
}

/** A score from 1 to 10, or null to clear it (back to unscored). */
export async function setApplicationScore(role: unknown, id: unknown, score: unknown): Promise<ReviewResult> {
  const valid = score === null || (typeof score === 'number' && Number.isInteger(score) && score >= 1 && score <= 10)
  if (!valid) return { ok: false, error: 'Pick a score from 1 to 10.' }
  return updateOne(role, id, 'score', score)
}

/** Any of the four statuses, including back to 'pending' to undo a decision. */
export async function setApplicationStatus(role: unknown, id: unknown, status: unknown): Promise<ReviewResult> {
  if (!isReviewStatus(status)) return { ok: false, error: NOT_SAVED }
  return updateOne(role, id, 'status', status)
}
