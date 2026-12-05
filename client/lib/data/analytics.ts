import 'server-only'

import { hackerForm } from '@/lib/application/forms/hacker'
import type { MultiChoiceQuestion } from '@/lib/application/types'
import { requireRole } from '@/lib/auth/dal'
import { fetchAllPages } from '@/lib/supabase/batch'
import { createClient } from '@/lib/supabase/server'
import { logSupabaseError } from '@/lib/supabase/logError'

// Answer counts for the dashboard's charts: how many hacker applicants picked each option of the
// "interested in" questions. Read-only. Reads only those columns (no names, ids or other answers)
// and counts on the server, so only the totals reach the browser.

export type OptionCount = { label: string; count: number }

export type QuestionChart = {
  id: string
  title: string
  /** The question as applicants saw it. */
  prompt: string
  /** Applications that picked at least one option. */
  respondents: number
  /** Every option, most picked first, plus "Other" when anyone wrote one in. */
  counts: OptionCount[]
}

/** The charted questions, with a short title for each. Order = order on the dashboard. */
const CHARTS: [id: string, title: string][] = [
  ['interested_tech_industries', 'Interested Tech Industries'],
  ['interested_fields', 'Interested Fields'],
  ['interested_technical_sessions', 'Interested Technical Sessions'],
  ['interested_career_sessions', 'Interested Career Sessions'],
  ['interested_community_sessions', 'Interested Community Sessions'],
  ['interested_themed_sessions', 'Interested Themed Sessions'],
]

const OTHER_LABEL = 'Other'

const multiChoice = new Map(
  hackerForm
    .flatMap((section) => section.questions)
    .filter((question): question is MultiChoiceQuestion => question.type === 'multi_choice')
    .map((question) => [question.id, question])
)

const questions = CHARTS.flatMap(([id, title]) => {
  const question = multiChoice.get(id)
  return question ? [{ question, title }] : []
})

export async function getHackerInterestCharts(): Promise<QuestionChart[]> {
  await requireRole(['admin'])
  const supabase = await createClient()

  // Ordered by the primary key only so pages don't overlap; it isn't selected.
  const { data, error } = await fetchAllPages((from, to) =>
    supabase
      .from('hacker')
      .select(questions.map(({ question }) => question.id).join(','))
      .order('hacker_id')
      .range(from, to)
      .overrideTypes<Record<string, unknown>[], { merge: false }>()
  )

  if (error) {
    logSupabaseError('getHackerInterestCharts: failed to load answers', error)
    throw new Error('Could not load dashboard charts.')
  }

  return questions.map(({ question, title }) => {
    const labels = new Map(question.options.map((option) => [option.value, option.label]))
    const counts = new Map<string, number>(question.options.map((option) => [option.label, 0]))
    let other = 0
    let respondents = 0

    for (const row of data ?? []) {
      const picked = row[question.id]
      if (!Array.isArray(picked) || picked.length === 0) continue
      respondents += 1
      // Count each option once per applicant, even if it was somehow stored twice.
      let wroteOther = false
      for (const value of new Set(picked)) {
        if (typeof value !== 'string') continue
        const label = labels.get(value)
        // Anything that isn't a listed option is a written-in "Other: <text>" answer.
        if (label !== undefined) counts.set(label, (counts.get(label) ?? 0) + 1)
        else if (value.trim() !== '') wroteOther = true
      }
      if (wroteOther) other += 1
    }

    const sorted = [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count)
    if (other > 0) sorted.push({ label: OTHER_LABEL, count: other })

    return { id: question.id, title, prompt: question.prompt, respondents, counts: sorted }
  })
}
