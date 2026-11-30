// Supabase (PostgREST) errors log as `{}` in the Next.js dev overlay, which hides what went wrong.
// This logs the parts that matter instead, e.g.
//   getApplicationSummaries: failed to load drafts [42703] column hacker_draft.role does not exist

type MaybeSupabaseError = { message?: unknown; code?: unknown; details?: unknown; hint?: unknown } | null | undefined

/** Hints for the errors that mean "a migration hasn't been applied yet". */
const MISSING_SCHEMA: Record<string, string> = {
  '42P01': 'a table is missing: apply the latest migrations in supabase/migrations',
  '42703': 'a column is missing: apply the latest migrations in supabase/migrations',
  PGRST204: 'a column is missing from the schema cache: apply the latest migrations, then reload the schema',
  PGRST205: 'a table is missing from the schema cache: apply the latest migrations, then reload the schema',
}

export function logSupabaseError(label: string, error: unknown) {
  if (typeof error !== 'object' || error === null) {
    console.error(label, error)
    return
  }
  const { message, code, details, hint } = error as MaybeSupabaseError & object
  const parts = [
    code ? `[${String(code)}]` : null,
    typeof message === 'string' ? message : null,
    typeof details === 'string' && details ? `(${details})` : null,
    typeof hint === 'string' && hint ? `hint: ${hint}` : null,
    typeof code === 'string' && MISSING_SCHEMA[code] ? `→ ${MISSING_SCHEMA[code]}` : null,
  ].filter(Boolean)
  if (parts.length > 0) console.error(`${label} ${parts.join(' ')}`)
  else console.error(label, error)
}
