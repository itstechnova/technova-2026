import 'server-only'

import { ROLES, type ApplicationRole } from '@/lib/application/applicationTypes'
import { hackerForm } from '@/lib/application/forms/hacker'
import { resume } from '@/lib/application/forms/shared'
import type { Answers, Form, Question } from '@/lib/application/types'
import { isReviewStatus, type ReviewStatus } from '@/lib/applicationReview'
import { requireRole } from '@/lib/auth/dal'
import { rowToAnswers, type DbRow } from '@/lib/data/hackerApplication'
import { fetchAllPages, fetchByIds } from '@/lib/supabase/batch'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Every submitted application of one kind (hacker, mentor, volunteer or judge), for the admin
// review pages. Read-only. Reads with the organizer's own session, so RLS decides what comes back:
// admins can read every application row and every public.user row.
//
// An application's answers live in two places: the shared profile on public.user (questions with
// `table: "user"`) and the application's own row. A question's id is its column name.

export type ReviewSource = {
  form: Form
  table: ApplicationRole
  idColumn: `${ApplicationRole}_id`
}

/** Where each application is stored. The only place table names come from. */
export const REVIEW_SOURCES: Record<ApplicationRole, ReviewSource> = {
  hacker: { form: hackerForm, table: 'hacker', idColumn: 'hacker_id' },
  mentor: { form: ROLES.mentor.form, table: ROLES.mentor.table, idColumn: ROLES.mentor.idColumn },
  volunteer: { form: ROLES.volunteer.form, table: ROLES.volunteer.table, idColumn: ROLES.volunteer.idColumn },
  judge: { form: ROLES.judge.form, table: ROLES.judge.table, idColumn: ROLES.judge.idColumn },
}

export type ReviewRow = {
  id: string
  firstName: string
  lastName: string
  /** The account's email. */
  email: string
  /** ISO timestamp, or null for rows from before submissions were timestamped. */
  submittedAt: string | null
  status: ReviewStatus
  /** 1–10, or null when nobody has scored it yet. */
  score: number | null
  /** Every answer, keyed by question id, from both the application row and public.user. */
  answers: Answers
  /** A short-lived link to the resume, or null when there is none or it could not be signed. */
  resumeUrl: string | null
}

export type ReviewList = {
  rows: ReviewRow[]
  /**
   * Whether the `status` column exists (20261130000000_application_status applied). Until it
   * does, every application reads as pending and the dashboard does not offer decisions.
   */
  decisionsEnabled: boolean
}

/** How long a resume link on the dashboard stays valid. */
const RESUME_LINK_SECONDS = 60 * 60

const questionsOf = (form: Form): Question[] => form.flatMap((section) => section.questions)
const text = (value: unknown) => (typeof value === 'string' ? value : '')

export async function listApplications(role: ApplicationRole): Promise<ReviewList> {
  await requireRole(['admin'])
  const { form, table, idColumn } = REVIEW_SOURCES[role]
  const supabase = await createClient()

  // `*` rather than a column list, so the page also loads before the status migration.
  // Ordered by the primary key so pages don't overlap; the table sorts by date itself.
  const [applicationResult, statusProbe] = await Promise.all([
    fetchAllPages((from, to) =>
      supabase
        .from(table)
        .select('*')
        .order(idColumn)
        .range(from, to)
        .overrideTypes<DbRow[], { merge: false }>()
    ),
    // Reads no rows: only asks whether the column exists.
    supabase.from(table).select('status').limit(0),
  ])

  if (applicationResult.error) {
    logSupabaseError(`listApplications(${role}): failed to load applications`, applicationResult.error)
    throw new Error(`Could not load ${role} applications.`)
  }
  if (statusProbe.error && statusProbe.error.code !== '42703') {
    logSupabaseError(`listApplications(${role}): failed to check for the status column`, statusProbe.error)
  }
  const decisionsEnabled = !statusProbe.error

  const applications = applicationResult.data ?? []
  if (applications.length === 0) return { rows: [], decisionsEnabled }

  const questions = questionsOf(form)
  const userQuestions = questions.filter((question) => question.table === 'user')
  const ownQuestions = questions.filter((question) => question.table !== 'user')
  const ids = applications.map((row) => String(row[idColumn]))

  const userColumns = new Set(['user_id', 'first_name', 'last_name', 'email', ...userQuestions.map((q) => q.id)])
  const { data: users, error: userError } = await fetchByIds(ids, (batch) =>
    supabase
      .from('user')
      .select([...userColumns].join(','))
      .in('user_id', batch)
      .overrideTypes<DbRow[], { merge: false }>()
  )

  if (userError) {
    logSupabaseError(`listApplications(${role}): failed to load profiles`, userError)
    throw new Error(`Could not load ${role} applications.`)
  }

  const usersById = new Map((users ?? []).map((row) => [String(row.user_id), row]))

  // One request for every resume link. A failure only loses the links, not the page.
  const resumePaths = [...usersById.values()]
    .map((row) => row[resume.id])
    .filter((path): path is string => typeof path === 'string' && path !== '')
  const resumeUrls = new Map<string, string>()
  if (resumePaths.length > 0) {
    const { data: signed, error: signError } = await supabase.storage
      .from(resume.bucket)
      .createSignedUrls(resumePaths, RESUME_LINK_SECONDS)
    if (signError) logSupabaseError(`listApplications(${role}): failed to sign resume links`, signError)
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl && !item.error) resumeUrls.set(item.path, item.signedUrl)
    }
  }

  const rows = applications.map((application): ReviewRow => {
    const id = String(application[idColumn])
    const user = usersById.get(id) ?? null
    const resumePath = user?.[resume.id]
    const score = application.score

    return {
      id,
      firstName: text(user?.first_name),
      lastName: text(user?.last_name),
      email: text(user?.email) || text(application.contact_email) || text(user?.contact_email),
      submittedAt: typeof application.submitted_at === 'string' ? application.submitted_at : null,
      status: isReviewStatus(application.status) ? application.status : 'pending',
      score: typeof score === 'number' ? score : null,
      answers: { ...rowToAnswers(userQuestions, user), ...rowToAnswers(ownQuestions, application) },
      resumeUrl: typeof resumePath === 'string' ? (resumeUrls.get(resumePath) ?? null) : null,
    }
  })

  return { rows, decisionsEnabled }
}
