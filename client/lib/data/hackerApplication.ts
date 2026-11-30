import 'server-only'

import { hackerForm } from '@/lib/application/forms/hacker'
import type { Answers, AnswerValue, Form, Question } from '@/lib/application/types'
import { isVisible } from '@/lib/application/validate'
import { requireRole } from '@/lib/auth/dal'
import { createClient } from '@/lib/supabase/server'

export type ApplicationTable = 'hacker' | 'user'

/** A database row as returned by / sent to Supabase, keyed by column name. */
export type DbRow = Record<string, unknown>

/**
 * The questions of a form stored in `table`. A question's id is its column name, so this is the
 * single source of the column mapping: adding a question = adding config + a column.
 */
export function questionsForTable(form: Form, table: ApplicationTable): Question[] {
  return form
    .flatMap((section) => section.questions)
    .filter((question) => (question.table ?? 'hacker') === table)
}

/** Numeric answers (e.g. `age`) are stored as integers. */
export function isNumberQuestion(question: Question): boolean {
  return (
    (question.type === 'short_text' && question.inputType === 'number') ||
    (question.type === 'dropdown' && question.numeric === true)
  )
}

/** Maps a stored column value back to the form's answer shape. `undefined` = no answer. */
export function toAnswer(question: Question, value: unknown): AnswerValue | undefined {
  if (value === null || value === undefined) return undefined

  switch (question.type) {
    case 'consent':
      return typeof value === 'boolean' ? value : undefined
    case 'multi_choice':
    case 'checkbox_grid':
    case 'link_list':
      return Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : undefined
    default:
      if (typeof value === 'number') return String(value)
      return typeof value === 'string' ? value : undefined
  }
}

export function rowToAnswers(questions: Question[], row: DbRow | null): Answers {
  const answers: Answers = {}
  if (!row) return answers

  for (const question of questions) {
    const answer = toAnswer(question, row[question.id])
    if (answer !== undefined) answers[question.id] = answer
  }
  return answers
}

/** The signed-in user's submitted hacker application, or null when they have not submitted. */
export async function getMyHackerApplication(): Promise<{
  answers: Answers
  submittedAt: string | null
} | null> {
  const user = await requireRole(['applicant', 'admin'])
  if (!user) throw new Error('Not signed in.')
  const supabase = await createClient()

  const hackerQuestions = questionsForTable(hackerForm, 'hacker')
  const userQuestions = questionsForTable(hackerForm, 'user')

  const { data: hackerRow, error: hackerError } = await supabase
    .from('hacker')
    .select(['submitted_at', ...hackerQuestions.map((question) => question.id)].join(','))
    .eq('hacker_id', user.id)
    .maybeSingle<DbRow>()

  if (hackerError) {
    console.error('getMyHackerApplication: failed to load hacker row', hackerError)
    throw new Error('Could not load your application.')
  }
  if (!hackerRow) return null

  const { data: userRow, error: userError } = await supabase
    .from('user')
    .select(userQuestions.map((question) => question.id).join(','))
    .eq('user_id', user.id)
    .maybeSingle<DbRow>()

  if (userError) {
    console.error('getMyHackerApplication: failed to load user row', userError)
    throw new Error('Could not load your application.')
  }

  const submittedAt = hackerRow.submitted_at

  return {
    answers: {
      ...rowToAnswers(userQuestions, userRow),
      ...rowToAnswers(hackerQuestions, hackerRow),
    },
    submittedAt: typeof submittedAt === 'string' ? submittedAt : null,
  }
}

/** Maps one cleaned answer to its column value. Unanswered questions are stored as null. */
export function toColumn(
  question: Question,
  value: AnswerValue | undefined,
  visible: boolean
): string | string[] | boolean | number | null {
  switch (question.type) {
    case 'consent':
      // An unticked consent that was shown is an explicit "no".
      return visible ? value === true : null
    case 'multi_choice':
    case 'checkbox_grid':
    case 'link_list': {
      if (!Array.isArray(value)) return null
      const items = value.filter((item) => typeof item === 'string' && item !== '')
      return items.length > 0 ? items : null
    }
    default: {
      if (typeof value !== 'string' || value === '') return null
      return isNumberQuestion(question) ? Number.parseInt(value, 10) : value
    }
  }
}

/** Builds a row from the form's own question ids only; client input is never spread in. */
export function buildRow(questions: Question[], answers: Answers): DbRow {
  const row: DbRow = {}
  for (const question of questions) {
    row[question.id] = toColumn(question, answers[question.id], isVisible(question, answers))
  }
  return row
}
