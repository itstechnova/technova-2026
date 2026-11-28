'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { ROLES, isRoleType, type RoleType } from '@/lib/application/applicationTypes'
import { roleApplicationsOpen } from '@/lib/application/config'
import { formatAnswer } from '@/lib/application/format'
import type { Answers, SubmitResult } from '@/lib/application/types'
import { fileOwner, isVisible, validateForm, visibleAnswers } from '@/lib/application/validate'
import { requireRole } from '@/lib/auth/dal'
import { buildRow, type DbRow } from '@/lib/data/hackerApplication'
import {
  hasHackerApplication,
  pickAnswers,
  profileQuestions,
  roleQuestions,
  savableProfileColumns,
} from '@/lib/data/roleApplications'
import { hasHackerActivity } from '@/lib/data/track'
import { sendRoleApplicationCopyEmail } from '@/lib/resend/send'
import { SITE_URL } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'

// Mentor / volunteer / judge applications (Figma "08 · … v2"). Server Actions are public
// endpoints: each one re-checks the session and treats every argument as untrusted.

const GENERIC_ERROR = 'Something went wrong while submitting your application. Please try again.'
const INVALID = 'Some answers need your attention. Please review them and try again.'
const CLOSED = 'Applications closed on Dec 11, 2026.'

export type SaveRoleDraftResult = { ok: true; savedAt: string } | { ok: false }

/**
 * Marks the account as a mentor/volunteer/judge one, unless it already has a track or has started
 * a hacker application (a hacker trying a role form keeps their hacker dashboard).
 */
async function claimSupportTrack(userId: string, metadataTrack: unknown) {
  if (metadataTrack !== undefined) return
  if (await hasHackerActivity(userId)) return
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ data: { track: 'support' } })
  if (error) console.error('claimSupportTrack: failed to set the track', error)
}

/**
 * Autosave (Figma note 3). Role-specific answers go to public.role_draft; shared profile answers
 * that are complete and valid go straight to public.user, so every form and every submitted
 * application sees them at once (note 12).
 */
export async function saveRoleDraft(role: unknown, answers: unknown): Promise<SaveRoleDraftResult> {
  const user = await requireRole(['applicant', 'admin'])
  if (!user || !isRoleType(role) || !roleApplicationsOpen()) return { ok: false }
  const { form } = ROLES[role]

  const savedAt = new Date().toISOString()
  const supabase = await createClient()
  const { error } = await supabase.from('role_draft').upsert(
    { user_id: user.id, role, answers: pickAnswers(roleQuestions(form), answers), updated_at: savedAt },
    { onConflict: 'user_id,role' }
  )
  if (error) {
    console.error('saveRoleDraft: failed to save draft', error)
    return { ok: false }
  }

  const profile = savableProfileColumns(form, pickAnswers(profileQuestions(form), answers))
  if (Object.keys(profile).length > 0) {
    const { error: profileError } = await supabase.from('user').update(profile).eq('user_id', user.id)
    if (profileError) console.error('saveRoleDraft: failed to update the profile', profileError)
  }

  await claimSupportTrack(user.id, user.user_metadata?.track)
  return { ok: true, savedAt }
}

/** The submitted answers, grouped by section as display text, for the "Send me a copy" email. */
function answerGroups(role: RoleType, answers: Answers) {
  return ROLES[role].form.map((section) => ({
    title: section.title,
    answers: section.questions
      .filter((question) => isVisible(question, answers))
      .map((question) => ({ question: question.prompt, answer: formatAnswer(question, answers[question.id]) })),
  }))
}

/**
 * Submits a role application, or saves changes to one already submitted (allowed until the
 * deadline, note "you can edit submitted answers until then").
 */
export async function submitRoleApplication(
  role: unknown,
  answers: unknown,
  sendCopy: unknown
): Promise<SubmitResult> {
  const user = await requireRole(['applicant', 'admin'])
  if (!user) return { ok: false, error: 'Please sign in again.' }
  if (!isRoleType(role)) return { ok: false, error: GENERIC_ERROR }
  if (!roleApplicationsOpen()) return { ok: false, error: CLOSED }

  const { form, table, idColumn, title } = ROLES[role]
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
    console.error('submitRoleApplication: failed to update user row', userError ?? `no public.user row for ${user.id}`)
    return { ok: false, error: GENERIC_ERROR }
  }

  // 2. The application itself: created the first time, updated after that.
  const { data: existing, error: existingError } = await supabase
    .from(table)
    .select(idColumn)
    .eq(idColumn, user.id)
    .maybeSingle()
  if (existingError) {
    console.error(`submitRoleApplication: failed to check for an existing ${table} row`, existingError)
    return { ok: false, error: GENERIC_ERROR }
  }

  const now = new Date().toISOString()
  const roleRow: DbRow = buildRow(roleQuestions(form), cleaned)
  const { error: writeError } = existing
    ? await supabase.from(table).update({ ...roleRow, updated_at: now }).eq(idColumn, user.id)
    : await supabase.from(table).insert({ ...roleRow, [idColumn]: user.id, submitted_at: now, updated_at: now })
  if (writeError) {
    console.error(`submitRoleApplication: failed to write ${table} row`, writeError)
    return { ok: false, error: GENERIC_ERROR }
  }

  // The draft has done its job. Best effort: the submitted row wins when the page loads either way.
  const { error: draftError } = await supabase.from('role_draft').delete().eq('user_id', user.id).eq('role', role)
  if (draftError) console.error('submitRoleApplication: failed to delete the draft', draftError)

  await claimSupportTrack(user.id, user.user_metadata?.track)

  // "Send me a copy of my responses". Best effort: the application is saved either way.
  if (sendCopy === true) {
    const to = typeof cleaned.contact_email === 'string' ? cleaned.contact_email : user.email
    if (to) {
      try {
        const origin = (await headers()).get('origin') ?? SITE_URL
        await sendRoleApplicationCopyEmail(to, {
          applicationTitle: title,
          firstName: typeof cleaned.first_name === 'string' ? cleaned.first_name : undefined,
          groups: answerGroups(role, cleaned),
          portalUrl: `${origin}/applicant/support`,
          hackerOnFile: await hasHackerApplication(user.id),
          updated: Boolean(existing),
        })
      } catch (emailError) {
        console.error('submitRoleApplication: failed to send the copy', emailError)
      }
    }
  }

  revalidatePath('/applicant', 'layout')
  return { ok: true }
}

/** Saves the applicant's order of preference across their role applications (drag to reorder). */
export async function setRolePreferences(order: unknown): Promise<{ ok: boolean }> {
  const user = await requireRole(['applicant', 'admin'])
  if (!user || !roleApplicationsOpen() || !Array.isArray(order)) return { ok: false }
  const roles = [...new Set(order.filter(isRoleType))]

  const supabase = await createClient()
  const { error } = await supabase.from('user').update({ role_preferences: roles }).eq('user_id', user.id)
  if (error) {
    console.error('setRolePreferences: failed to save', error)
    return { ok: false }
  }
  revalidatePath('/applicant', 'layout')
  return { ok: true }
}
