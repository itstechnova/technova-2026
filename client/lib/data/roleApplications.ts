import 'server-only'

import { cache } from 'react'

import {
  APPLICATION_ROLES,
  ROLE_TYPES,
  ROLES,
  isApplicationRole,
  type ApplicationRole,
  type RoleType,
} from '@/lib/application/applicationTypes'
import { hackerForm } from '@/lib/application/forms/hacker'
import type { AnswerValue, Answers, Form, Question } from '@/lib/application/types'
import { isAnswered, isVisible, validateQuestion } from '@/lib/application/validate'
import { rowToAnswers, type DbRow } from '@/lib/data/hackerApplication'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Reads for the applications in the portal, mostly the mentor / volunteer / judge ones. An application's answers live in two
// places: the shared profile on public.user (questions with `table: "user"`) and the role's own row
// (public.mentor etc.), which exists only once it has been submitted. Unfinished role-specific
// answers are in public.hacker_draft, one row per application (role 'hacker', 'mentor', 'volunteer' or 'judge').

export type ApplicationStatus = 'not_started' | 'draft' | 'submitted'

export type ApplicationSummary = {
  role: ApplicationRole
  status: ApplicationStatus
  /** 1 = first choice; null until it has been submitted. */
  rank: number | null
  submittedAt: string | null
  /** Required questions still unanswered, counting shared profile answers. */
  questionsLeft: number
}

const questionsOf = (form: Form) => form.flatMap((section) => section.questions)

/** The form's questions stored on public.user. */
export const profileQuestions = (form: Form) => questionsOf(form).filter((question) => question.table === 'user')

/** The form's questions stored on its own role table. */
export const roleQuestions = (form: Form) => questionsOf(form).filter((question) => question.table !== 'user')

const MAX_TEXT = 5000
const MAX_ITEMS = 60

function cleanValue(value: unknown): AnswerValue | undefined {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') return value.slice(0, MAX_TEXT)
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .slice(0, MAX_ITEMS)
      .map((item) => item.slice(0, MAX_TEXT))
  }
  return undefined
}

/** Keeps only `questions`' ids, in the shapes the form uses. Never trusts what it is given. */
export function pickAnswers(questions: Question[], input: unknown): Answers {
  const answers: Answers = {}
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return answers
  const record = input as Record<string, unknown>
  for (const question of questions) {
    if (!Object.hasOwn(record, question.id)) continue
    const clean = cleanValue(record[question.id])
    if (clean !== undefined) answers[question.id] = clean
  }
  return answers
}

/**
 * Profile answers worth writing to public.user outside of a submit (Save as Draft): answered and valid
 * for this form. An emptied or half-typed answer is left alone, so saving a draft never blanks or
 * corrupts a detail an already-submitted application relies on.
 */
export function savableProfileColumns(form: Form, answers: Answers): DbRow {
  const row: DbRow = {}
  for (const question of profileQuestions(form)) {
    const value = answers[question.id]
    if (!isAnswered(question, value) || validateQuestion(question, answers) !== null) continue
    row[question.id] = typeof value === 'string' ? value.trim() : value
  }
  return row
}

/**
 * The signed-in user's shared profile answers that fit `form`. A stored answer this form would
 * reject (e.g. a hacker-form gender option) is left out, so it isn't prefilled as an error.
 */
export async function getRoleProfileAnswers(userId: string, form: Form): Promise<Answers> {
  const questions = profileQuestions(form)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('user')
    .select(questions.map((question) => question.id).join(','))
    .eq('user_id', userId)
    .maybeSingle<DbRow>()
  if (error) logSupabaseError('getRoleProfileAnswers: failed to load user row', error)

  const answers = rowToAnswers(questions, data ?? null)
  for (const question of questions) {
    if (answers[question.id] !== undefined && validateQuestion(question, answers) !== null) {
      delete answers[question.id]
    }
  }
  return answers
}

/** The role-specific answers of a submitted application, or null when it hasn't been submitted. */
export async function getSubmittedRoleAnswers(
  userId: string,
  role: RoleType
): Promise<{ answers: Answers; submittedAt: string | null } | null> {
  const { form, table, idColumn } = ROLES[role]
  const questions = roleQuestions(form)
  const supabase = await createClient()
  const { data, error } = await supabase
    .from(table)
    .select(['submitted_at', ...questions.map((question) => question.id)].join(','))
    .eq(idColumn, userId)
    .maybeSingle<DbRow>()

  if (error) {
    logSupabaseError(`getSubmittedRoleAnswers: failed to load ${table} row`, error)
    throw new Error('Could not load your application.')
  }
  if (!data) return null
  return {
    answers: rowToAnswers(questions, data),
    submittedAt: typeof data.submitted_at === 'string' ? data.submitted_at : null,
  }
}

/** The role-specific answers of an unfinished application, or null. A failed read counts as none. */
export async function getRoleDraft(userId: string, role: RoleType): Promise<Answers | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('hacker_draft')
    .select('answers')
    .eq('user_id', userId)
    .eq('role', role)
    .maybeSingle()
  if (error) {
    logSupabaseError('getRoleDraft: failed to load draft', error)
    return null
  }
  return data ? pickAnswers(roleQuestions(ROLES[role].form), data.answers) : null
}

function requiredLeft(form: Form, answers: Answers): number {
  return questionsOf(form).filter(
    (question) => question.required && isVisible(question, answers) && !isAnswered(question, answers[question.id])
  ).length
}

/** Where each application's submitted row lives, and the form its draft is counted against. */
const SOURCES: Record<ApplicationRole, { table: string; idColumn: string; form: Form }> = {
  hacker: { table: 'hacker', idColumn: 'hacker_id', form: hackerForm },
  ...(Object.fromEntries(
    ROLE_TYPES.map((role) => [role, { table: ROLES[role].table, idColumn: ROLES[role].idColumn, form: ROLES[role].form }])
  ) as Record<RoleType, { table: string; idColumn: string; form: Form }>),
}

/**
 * Every application's state for the portal (hacker, mentor, volunteer, judge), in the applicant's
 * order of preference: ranked submitted ones first, then drafts, then the rest. Read once per
 * request: the layout's sidebar and the page both ask for it.
 */
export const getApplicationSummaries = cache(async (userId: string): Promise<ApplicationSummary[]> => {
  const supabase = await createClient()
  const [rows, drafts, profileRow] = await Promise.all([
    Promise.all(
      APPLICATION_ROLES.map(async (role) => {
        const { table, idColumn } = SOURCES[role]
        const { data, error } = await supabase
          .from(table)
          .select('submitted_at')
          .eq(idColumn, userId)
          .maybeSingle<DbRow>()
        if (error) logSupabaseError(`getApplicationSummaries: failed to load ${table} row`, error)
        return data
      })
    ),
    // Every draft the account has, one per application.
    supabase.from('hacker_draft').select('role, answers').eq('user_id', userId),
    supabase
      .from('user')
      .select(
        [
          'role_preferences',
          ...new Set(APPLICATION_ROLES.flatMap((role) => profileQuestions(SOURCES[role].form).map((question) => question.id))),
        ].join(',')
      )
      .eq('user_id', userId)
      .maybeSingle<DbRow>(),
  ])
  if (drafts.error) logSupabaseError('getApplicationSummaries: failed to load drafts', drafts.error)
  if (profileRow.error) logSupabaseError('getApplicationSummaries: failed to load profile', profileRow.error)

  const draftByRole = new Map<ApplicationRole, unknown>()
  for (const draft of drafts.data ?? []) {
    if (isApplicationRole(draft.role)) draftByRole.set(draft.role, draft.answers)
  }

  const summaries = APPLICATION_ROLES.map((role, index): Omit<ApplicationSummary, 'rank'> => {
    const row = rows[index]
    const { form } = SOURCES[role]
    if (row) {
      return {
        role,
        status: 'submitted',
        submittedAt: typeof row.submitted_at === 'string' ? row.submitted_at : null,
        questionsLeft: 0,
      }
    }
    const draft = draftByRole.get(role)
    if (draft === undefined) return { role, status: 'not_started', submittedAt: null, questionsLeft: 0 }
    const answers = {
      ...rowToAnswers(profileQuestions(form), profileRow.data ?? null),
      // The hacker draft also holds its profile answers until submit; role drafts don't.
      ...pickAnswers(role === 'hacker' ? questionsOf(form) : roleQuestions(form), draft),
    }
    return { role, status: 'draft', submittedAt: null, questionsLeft: requiredLeft(form, answers) }
  })

  return rankApplications(summaries, profileRow.data?.role_preferences)
})

/**
 * Submitted applications in the applicant's order of preference (saved order first, then any not
 * yet placed, in the default order), numbered 1st, 2nd…. Only submitted ones can be ranked; drafts
 * come next and not-started ones last, both unranked.
 */
export function rankApplications<T extends { role: ApplicationRole; status: ApplicationStatus }>(
  summaries: T[],
  savedOrder: unknown
): (T & { rank: number | null })[] {
  const saved = Array.isArray(savedOrder) ? savedOrder.filter(isApplicationRole) : []
  const position = (role: ApplicationRole) => {
    const index = saved.indexOf(role)
    return index === -1 ? saved.length + APPLICATION_ROLES.indexOf(role) : index
  }
  const submitted = summaries
    .filter((summary) => summary.status === 'submitted')
    .sort((a, b) => position(a.role) - position(b.role))
    .map((summary, index) => ({ ...summary, rank: index + 1 }))
  const unranked = (status: ApplicationStatus) =>
    summaries.filter((summary) => summary.status === status).map((summary) => ({ ...summary, rank: null }))
  return [...submitted, ...unranked('draft'), ...unranked('not_started')]
}
