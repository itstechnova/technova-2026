import 'server-only'

import { ROLE_TYPES, ROLES, isRoleType, type RoleType } from '@/lib/application/applicationTypes'
import type { AnswerValue, Answers, Form, Question } from '@/lib/application/types'
import { isAnswered, isVisible, validateQuestion } from '@/lib/application/validate'
import { rowToAnswers, type DbRow } from '@/lib/data/hackerApplication'
import { createClient } from '@/lib/supabase/server'

// Reads for the mentor / volunteer / judge applications. An application's answers live in two
// places: the shared profile on public.user (questions with `table: "user"`) and the role's own row
// (public.mentor etc.), which exists only once it has been submitted. Unfinished role-specific
// answers are in public.role_draft.

export type RoleStatus = 'not_started' | 'draft' | 'submitted'

export type RoleSummary = {
  role: RoleType
  status: RoleStatus
  /** 1 = first choice; null when the role hasn't been started. */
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
 * Profile answers worth writing to public.user outside of a submit (autosave): answered and valid
 * for this form. An emptied or half-typed answer is left alone, so autosave never blanks or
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
  if (error) console.error('getRoleProfileAnswers: failed to load user row', error)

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
    console.error(`getSubmittedRoleAnswers: failed to load ${table} row`, error)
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
    .from('role_draft')
    .select('answers')
    .eq('user_id', userId)
    .eq('role', role)
    .maybeSingle()
  if (error) {
    console.error('getRoleDraft: failed to load draft', error)
    return null
  }
  return data ? pickAnswers(roleQuestions(ROLES[role].form), data.answers) : null
}

/** Whether the account has a submitted hacker application (Figma note 10, "Hacker warning"). */
export async function hasHackerApplication(userId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('hacker').select('hacker_id').eq('hacker_id', userId).maybeSingle()
  if (error) console.error('hasHackerApplication: failed to check', error)
  return Boolean(data)
}

function requiredLeft(form: Form, answers: Answers): number {
  return questionsOf(form).filter(
    (question) => question.required && isVisible(question, answers) && !isAnswered(question, answers[question.id])
  ).length
}

/**
 * Every role application's state for the portal, in the applicant's order of preference: ranked
 * submitted ones first, then the rest in the default order.
 */
export async function getRoleSummaries(userId: string): Promise<RoleSummary[]> {
  const supabase = await createClient()
  const [rows, drafts, profileRow] = await Promise.all([
    Promise.all(
      ROLE_TYPES.map(async (role) => {
        const { table, idColumn } = ROLES[role]
        const { data, error } = await supabase
          .from(table)
          .select('submitted_at')
          .eq(idColumn, userId)
          .maybeSingle<DbRow>()
        if (error) console.error(`getRoleSummaries: failed to load ${table} row`, error)
        return data
      })
    ),
    supabase.from('role_draft').select('role, answers').eq('user_id', userId),
    supabase
      .from('user')
      .select(
        [
          'role_preferences',
          ...new Set(ROLE_TYPES.flatMap((role) => profileQuestions(ROLES[role].form).map((question) => question.id))),
        ].join(',')
      )
      .eq('user_id', userId)
      .maybeSingle<DbRow>(),
  ])
  if (drafts.error) console.error('getRoleSummaries: failed to load drafts', drafts.error)
  if (profileRow.error) console.error('getRoleSummaries: failed to load profile', profileRow.error)

  const draftByRole = new Map<RoleType, unknown>()
  for (const draft of drafts.data ?? []) {
    if (isRoleType(draft.role)) draftByRole.set(draft.role, draft.answers)
  }

  const summaries = ROLE_TYPES.map((role, index): Omit<RoleSummary, 'rank'> => {
    const row = rows[index]
    const { form } = ROLES[role]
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
      ...pickAnswers(roleQuestions(form), draft),
    }
    return { role, status: 'draft', submittedAt: null, questionsLeft: requiredLeft(form, answers) }
  })

  return rankRoles(summaries, profileRow.data?.role_preferences)
}

/**
 * Started applications in the applicant's order of preference (saved order first, then any not yet
 * placed, in the default order), numbered 1st, 2nd…; not-started ones after them, unranked.
 */
export function rankRoles<T extends { role: RoleType; status: RoleStatus }>(
  summaries: T[],
  savedOrder: unknown
): (T & { rank: number | null })[] {
  const saved = Array.isArray(savedOrder) ? savedOrder.filter(isRoleType) : []
  const position = (role: RoleType) => {
    const index = saved.indexOf(role)
    return index === -1 ? saved.length + ROLE_TYPES.indexOf(role) : index
  }
  const started = summaries
    .filter((summary) => summary.status !== 'not_started')
    .sort((a, b) => position(a.role) - position(b.role))
    .map((summary, index) => ({ ...summary, rank: index + 1 }))
  const notStarted = summaries
    .filter((summary) => summary.status === 'not_started')
    .map((summary) => ({ ...summary, rank: null }))
  return [...started, ...notStarted]
}
