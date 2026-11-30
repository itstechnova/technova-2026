'use server'

import { revalidatePath } from 'next/cache'

import { ROLES, isApplicationRole, isRoleType, type RoleType } from '@/lib/application/applicationTypes'
import { roleApplicationsOpen } from '@/lib/application/config'
import type { Answers, SubmitResult } from '@/lib/application/types'
import { fileOwner, validateForm, visibleAnswers } from '@/lib/application/validate'
import { decodeAnswers } from '@/lib/application/wire'
import { requireRole } from '@/lib/auth/dal'
import { buildRow, type DbRow } from '@/lib/data/hackerApplication'
import {
  getApplicationSummaries,
  pickAnswers,
  profileQuestions,
  roleQuestions,
  savableProfileColumns,
} from '@/lib/data/roleApplications'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Mentor / volunteer / judge applications (Figma "08 · … v2"). Server Actions are public
// endpoints: each one re-checks the session and treats every argument as untrusted.

const GENERIC_ERROR = 'Something went wrong while submitting your application. Please try again.'
const INVALID = 'Some answers need your attention. Please review them and try again.'
const CLOSED = 'Applications closed on Dec 11, 2026.'
const ALREADY_SUBMITTED = 'You’ve already submitted this application. Answers can’t be changed.'

/** Whether this account has already submitted this role's application. Null when the check failed. */
async function alreadySubmitted(role: RoleType, userId: string): Promise<boolean | null> {
  const { table, idColumn } = ROLES[role]
  const supabase = await createClient()
  const { data, error } = await supabase.from(table).select(idColumn).eq(idColumn, userId).maybeSingle()
  if (error) {
    logSupabaseError(`alreadySubmitted: failed to check ${table}`, error)
    return null
  }
  return Boolean(data)
}

export type SaveRoleDraftResult = { ok: true; savedAt: string } | { ok: false }

/**
 * "Save as Draft". Role-specific answers go to public.hacker_draft (with the role); shared profile answers
 * that are complete and valid go straight to public.user, so every form and every submitted
 * application sees them at once (note 12).
 */
export async function saveRoleDraft(role: unknown, encodedAnswers: unknown): Promise<SaveRoleDraftResult> {
  // Base64 on the wire, so Netlify's firewall never sees `_response"` in the body (lib/application/wire.ts).
  const answers = decodeAnswers(encodedAnswers)
  const user = await requireRole(['applicant', 'admin'])
  if (!user || !isRoleType(role) || !roleApplicationsOpen()) return { ok: false }
  // A submitted application is final: no draft on top of it.
  if ((await alreadySubmitted(role, user.id)) !== false) return { ok: false }
  const { form } = ROLES[role]

  const savedAt = new Date().toISOString()
  const supabase = await createClient()
  const { error } = await supabase.from('hacker_draft').upsert(
    { user_id: user.id, role, answers: pickAnswers(roleQuestions(form), answers), updated_at: savedAt },
    { onConflict: 'user_id,role' }
  )
  if (error) {
    logSupabaseError('saveRoleDraft: failed to save draft', error)
    return { ok: false }
  }

  const profile = savableProfileColumns(form, pickAnswers(profileQuestions(form), answers))
  if (Object.keys(profile).length > 0) {
    const { error: profileError } = await supabase.from('user').update(profile).eq('user_id', user.id)
    if (profileError) logSupabaseError('saveRoleDraft: failed to update the profile', profileError)
  }

  return { ok: true, savedAt }
}

/** Submits a role application. Each role can be submitted once; it can't be changed afterwards. */
export async function submitRoleApplication(
  role: unknown,
  encodedAnswers: unknown
): Promise<SubmitResult> {
  const answers = decodeAnswers(encodedAnswers)
  const user = await requireRole(['applicant', 'admin'])
  if (!user) return { ok: false, error: 'Please sign in again.' }
  if (!isRoleType(role)) return { ok: false, error: GENERIC_ERROR }
  if (!roleApplicationsOpen()) return { ok: false, error: CLOSED }
  const submitted = await alreadySubmitted(role, user.id)
  if (submitted === null) return { ok: false, error: GENERIC_ERROR }
  if (submitted) return { ok: false, error: ALREADY_SUBMITTED }

  const { form, table, idColumn } = ROLES[role]
  const input: Answers =
    typeof answers === 'object' && answers !== null && !Array.isArray(answers) ? (answers as Answers) : {}
  const cleaned = visibleAnswers(form, input)

  const fieldErrors = validateForm(form, cleaned)
  // An uploaded resume must be in the submitter's own folder (storage policies enforce the same).
  const resume = cleaned.resume_path
  if (typeof resume === 'string' && !fieldErrors.resume_path && fileOwner(resume) !== user.id) {
    fieldErrors.resume_path = 'Please upload your resume again.'
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, error: INVALID, fieldErrors }

  const supabase = await createClient()

  // 1. The shared profile, on the user's own public.user row (created by the signup trigger).
  const { data: updatedUsers, error: userError } = await supabase
    .from('user')
    .update(buildRow(profileQuestions(form), cleaned))
    .eq('user_id', user.id)
    .select('user_id')
  if (userError || !updatedUsers || updatedUsers.length === 0) {
    logSupabaseError('submitRoleApplication: failed to update user row', userError ?? `no public.user row for ${user.id}`)
    return { ok: false, error: GENERIC_ERROR }
  }

  // 2. The application itself. Its id is the primary key, so a second submit fails (23505).
  const roleRow: DbRow = buildRow(roleQuestions(form), cleaned)
  const { error: writeError } = await supabase
    .from(table)
    .insert({ ...roleRow, [idColumn]: user.id, submitted_at: new Date().toISOString() })
  if (writeError?.code === '23505') return { ok: false, error: ALREADY_SUBMITTED }
  if (writeError) {
    logSupabaseError(`submitRoleApplication: failed to write ${table} row`, writeError)
    return { ok: false, error: GENERIC_ERROR }
  }

  // The draft has done its job. Best effort: the submitted row wins when the page loads either way.
  const { error: draftError } = await supabase.from('hacker_draft').delete().eq('user_id', user.id).eq('role', role)
  if (draftError) logSupabaseError('submitRoleApplication: failed to delete the draft', draftError)

  revalidatePath('/applicant', 'layout')
  return { ok: true }
}

/** Saves the applicant's order of preference across their submitted applications, hacker included (drag to reorder). */
export async function setRolePreferences(order: unknown): Promise<{ ok: boolean }> {
  const user = await requireRole(['applicant', 'admin'])
  if (!user || !roleApplicationsOpen() || !Array.isArray(order)) return { ok: false }
  // Only submitted applications can be ranked.
  const submitted = new Set(
    (await getApplicationSummaries(user.id)).filter((row) => row.status === 'submitted').map((row) => row.role)
  )
  const roles = [...new Set(order.filter(isApplicationRole))].filter((role) => submitted.has(role))

  const supabase = await createClient()
  const { error } = await supabase.from('user').update({ role_preferences: roles }).eq('user_id', user.id)
  if (error) {
    logSupabaseError('setRolePreferences: failed to save', error)
    return { ok: false }
  }
  revalidatePath('/applicant', 'layout')
  return { ok: true }
}
